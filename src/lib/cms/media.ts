import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"
import { getDatabase } from "@/lib/cms/database"
import {
  MAX_UPLOAD_BYTES,
  MEDIA_PUBLIC_PATH,
  getMediaRoot,
} from "@/lib/cms/config"
import {
  RASTER_UPLOAD_MIME_TYPES,
  SVG_MIME_TYPE,
  TECHNOLOGY_ICON_FORMATS,
  TECHNOLOGY_ICON_MAX_BYTES,
  TECHNOLOGY_ICON_MIME_TYPES,
} from "./technology-icons"

export type MediaAsset = {
  id: string
  storageKey: string
  publicPath: string
  originalName: string
  mimeType: string
  width: number | null
  height: number | null
  sizeBytes: number
  createdAt: string
}

type MediaRow = {
  id: string
  storage_key: string
  public_path: string
  original_name: string
  mime_type: string
  width: number | null
  height: number | null
  size_bytes: number
  created_at: string
}

export type PreparedImage = {
  asset: MediaAsset
  data: Buffer
}

const mimeTypesByExtension: Record<string, string> = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": SVG_MIME_TYPE,
  ".webp": "image/webp",
}

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

function hasRasterSignature(input: Buffer) {
  return input.subarray(0, pngSignature.length).equals(pngSignature) ||
    (input[0] === 0xff && input[1] === 0xd8 && input[2] === 0xff) ||
    (input.toString("ascii", 0, 4) === "RIFF" && input.toString("ascii", 8, 12) === "WEBP") ||
    input.toString("ascii", 4, 8) === "ftyp"
}

function rowToMediaAsset(row: MediaRow): MediaAsset {
  return {
    id: row.id,
    storageKey: row.storage_key,
    publicPath: row.public_path,
    originalName: row.original_name,
    mimeType: row.mime_type,
    width: row.width,
    height: row.height,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  }
}

export function listTechnologyIconMedia() {
  return getDatabase().prepare(`
    SELECT public_path AS publicPath, original_name AS originalName FROM media
    WHERE mime_type IN (${TECHNOLOGY_ICON_MIME_TYPES.map(() => "?").join(", ")})
    ORDER BY created_at DESC, id
  `).all(...TECHNOLOGY_ICON_MIME_TYPES).map(row => ({
    publicPath: String(row.publicPath),
    originalName: String(row.originalName),
  }))
}

export function getMediaAssetsByPublicPaths(publicPaths: Iterable<string>) {
  const statement = getDatabase().prepare(
    `SELECT id, storage_key, public_path, original_name, mime_type,
            width, height, size_bytes, created_at
     FROM media
     WHERE public_path = ?
     LIMIT 1`,
  )
  const assets = new Map<string, MediaAsset>()

  for (const publicPath of publicPaths) {
    const row = statement.get(publicPath) as MediaRow | undefined

    if (row) {
      assets.set(row.id, rowToMediaAsset(row))
    }
  }

  return [...assets.values()]
}

export async function prepareUploadedImage(
  file: File,
  unsupportedFormat = "Upload a PNG, JPEG, WebP, or AVIF image.",
): Promise<PreparedImage> {
  if (!file.size || file.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `Images must be smaller than ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`,
    )
  }

  const input = Buffer.from(await file.arrayBuffer())
  // Only send potential raster files to Sharp. Its metadata and decode checks verify the format.
  if (!hasRasterSignature(input)) {
    throw new Error(unsupportedFormat)
  }

  const image = sharp(input, { failOn: "error" })
  const invalidImage = "The image is invalid or damaged."
  const metadata = await image.metadata().catch(() => { throw new Error(invalidImage) })
  if (!metadata.mediaType || !RASTER_UPLOAD_MIME_TYPES.includes(metadata.mediaType)) {
    throw new Error(unsupportedFormat)
  }

  const processed = await image.rotate().webp(
    metadata.format === "png"
      ? { lossless: true, effort: 4 }
      : { quality: 92, alphaQuality: 100, effort: 4 },
  ).toBuffer({ resolveWithObject: true }).catch(() => { throw new Error(invalidImage) })

  return prepareMedia(file.name, processed.data, "image/webp", processed.info.width, processed.info.height)
}

export async function prepareTechnologyIcon(file: File): Promise<PreparedImage> {
  if (!file.size || file.size > TECHNOLOGY_ICON_MAX_BYTES) {
    throw new Error(`Choose a ${TECHNOLOGY_ICON_FORMATS} image up to 512 KB.`)
  }
  if (file.type !== SVG_MIME_TYPE) {
    return prepareUploadedImage(file, `Upload a ${TECHNOLOGY_ICON_FORMATS} image.`)
  }

  const { sanitizeSvg } = await import("./sanitize-svg")
  const data = sanitizeSvg(Buffer.from(await file.arrayBuffer()))
  return prepareMedia(file.name, data, SVG_MIME_TYPE, null, null)
}

function prepareMedia(
  originalName: string,
  data: Buffer,
  mimeType: string,
  width: number | null,
  height: number | null,
): PreparedImage {
  const now = new Date()
  const id = crypto.randomUUID()
  const extension = mimeType === SVG_MIME_TYPE ? "svg" : "webp"
  const storageKey = path.posix.join(
    String(now.getUTCFullYear()),
    String(now.getUTCMonth() + 1).padStart(2, "0"),
    `${id}.${extension}`,
  )
  const asset: MediaAsset = {
    id,
    storageKey,
    publicPath: `${MEDIA_PUBLIC_PATH}/${storageKey}`,
    originalName: path.basename(originalName || "upload"),
    mimeType,
    width,
    height,
    sizeBytes: data.length,
    createdAt: now.toISOString(),
  }

  return { asset, data }
}

export function persistPreparedImage({ asset, data }: PreparedImage) {
  const destination = resolveMediaPath(asset.storageKey.split("/"))
  if (!destination) throw new Error("Invalid media storage key.")

  const temporaryDestination = `${destination}.tmp-${crypto.randomUUID()}`
  fs.mkdirSync(path.dirname(destination), { recursive: true })

  try {
    fs.writeFileSync(temporaryDestination, data, { flag: "wx" })
    fs.renameSync(temporaryDestination, destination)
  } finally {
    fs.rmSync(temporaryDestination, { force: true })
  }

  try {
    getDatabase()
      .prepare(
        `INSERT INTO media (
           id, storage_key, public_path, original_name, mime_type,
           width, height, size_bytes, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        asset.id,
        asset.storageKey,
        asset.publicPath,
        asset.originalName,
        asset.mimeType,
        asset.width,
        asset.height,
        asset.sizeBytes,
        asset.createdAt,
      )
  } catch (error) {
    const failures = deleteMediaAssetFiles([asset])
    for (const failure of failures) {
      console.error("Failed to roll back an image upload:", failure.error)
    }
    throw error
  }
}

export function resolveMediaPath(segments: string[]) {
  const mediaRoot = getMediaRoot()
  const candidate = path.resolve(mediaRoot, ...segments)
  const relative = path.relative(mediaRoot, candidate)

  if (
    !segments.length ||
    relative.startsWith("..") ||
    path.isAbsolute(relative)
  ) {
    return null
  }

  return candidate
}

export function deleteMediaAssetFiles(assets: MediaAsset[]) {
  const failures: Array<{ asset: MediaAsset; error: unknown }> = []

  for (const asset of assets) {
    const filePath = resolveMediaPath(asset.storageKey.split("/"))

    if (!filePath) {
      failures.push({
        asset,
        error: new Error(`Invalid media storage key: ${asset.storageKey}`),
      })
      continue
    }

    try {
      fs.unlinkSync(filePath)
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        continue
      }

      failures.push({ asset, error })
    }
  }

  return failures
}

export function getMediaMimeType(filePath: string) {
  return (
    mimeTypesByExtension[path.extname(filePath).toLowerCase()] ??
    "application/octet-stream"
  )
}
