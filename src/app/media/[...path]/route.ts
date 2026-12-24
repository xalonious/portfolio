import fs from "node:fs/promises"
import {
  getMediaMimeType,
  resolveMediaPath,
} from "@/lib/cms/media"
import { SVG_MIME_TYPE } from "@/lib/cms/technology-icons"

type MediaRouteProps = {
  params: Promise<{ path: string[] }>
}

export async function GET(_request: Request, { params }: MediaRouteProps) {
  const { path } = await params
  const filePath = resolveMediaPath(path)

  if (!filePath) {
    return new Response(null, { status: 404 })
  }

  try {
    const file = await fs.readFile(filePath)
    const mimeType = getMediaMimeType(filePath)
    const headers = new Headers({
      "Content-Type": mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    })
    if (mimeType === SVG_MIME_TYPE) {
      headers.set("Content-Security-Policy", "default-src 'none'; script-src 'none'; sandbox")
      headers.set("Content-Disposition", "attachment")
    }

    return new Response(file, { headers })
  } catch {
    return new Response(null, { status: 404 })
  }
}
