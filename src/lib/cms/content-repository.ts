import { randomUUID } from "node:crypto"
import { existsSync, readdirSync } from "node:fs"
import path from "node:path"
import { getDatabase, runTransaction } from "./database"
import { getMediaAssetsByPublicPaths } from "./media"
import {
  assertExperienceTechnologyReferences, parseContent,
  type CollectionName, type ContentDocuments,
} from "./content-schema"
import { TECHNOLOGY_ICON_MIME_TYPES } from "./technology-icons"

type CollectionRow = {
  draft_json: string | null
  published_json: string
  version: number
  published_at: string
}

function readCollection(name: CollectionName): CollectionRow {
  const row = getDatabase().prepare("SELECT * FROM portfolio_content WHERE collection = ?").get(name)
  if (!row) throw new Error("Portfolio collection is missing.")
  return row as CollectionRow
}

export function getContentEditor<K extends CollectionName>(name: K) {
  const row = readCollection(name)
  const revisions = getDatabase().prepare(
    "SELECT id, created_at AS createdAt FROM portfolio_content_revisions WHERE collection = ? ORDER BY created_at DESC, rowid DESC",
  ).all(name).map(row => ({ id: String(row.id), createdAt: String(row.createdAt) }))

  return {
    document: parseContent(name, JSON.parse(row.draft_json ?? row.published_json)),
    version: row.version,
    hasDraft: row.draft_json !== null,
    publishedAt: row.published_at,
    revisions,
  }
}

export function getTechnologyChoices() {
  const row = readCollection("technologies")
  const published = parseContent("technologies", JSON.parse(row.published_json)).technologies
  const draft = row.draft_json
    ? parseContent("technologies", JSON.parse(row.draft_json)).technologies
    : published
  const technologies = new Map(published.map(tech => [tech.id, {
    id: tech.id, name: tech.name, draftOnly: false,
  }]))
  for (const tech of draft) {
    technologies.set(tech.id, {
      id: tech.id, name: tech.name, draftOnly: !technologies.has(tech.id),
    })
  }
  return [...technologies.values()].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
}

export function listBundledTechnologyIcons() {
  return readdirSync(path.join(process.cwd(), "public", "tech"))
    .filter(file => /^[a-z0-9-]+\.svg$/.test(file))
    .sort()
    .map(file => `/tech/${file}`)
}

function validateIcons(document: ContentDocuments["technologies"]) {
  const references = document.technologies.flatMap(tech => tech.icon ? [tech.icon] : [])
  const mediaPaths = references.filter(icon => !icon.startsWith("/tech/"))
  const media = new Set(getMediaAssetsByPublicPaths(mediaPaths)
    .filter(asset => TECHNOLOGY_ICON_MIME_TYPES.includes(asset.mimeType))
    .map(asset => asset.publicPath))
  for (const icon of references) {
    const bundled = /^\/tech\/[a-z0-9-]+\.svg$/.test(icon) &&
      existsSync(path.join(process.cwd(), "public", icon.slice(1)))
    if (!bundled && !media.has(icon)) {
      throw new Error(`Invalid icon reference “${icon}”. Select a bundled icon or an image from the media library.`)
    }
  }
}

function writeContent<K extends CollectionName>(name: K, input: unknown, publish: boolean) {
  const document = parseContent(name, input)
  if (name === "technologies") {
    const registry = document as ContentDocuments["technologies"]
    validateIcons(registry)
    if (publish) {
      const current = parseContent("experience", JSON.parse(readCollection("experience").published_json))
      assertExperienceTechnologyReferences(current, registry.technologies.map(tech => tech.id), "published")
    }
  }
  if (name === "experience") {
    const available = publish
      ? (getDatabase().prepare("SELECT id FROM published_technologies").all() as { id: string }[])
      : getTechnologyChoices()
    assertExperienceTechnologyReferences(
      document as ContentDocuments["experience"],
      available.map(tech => tech.id),
      publish ? "published" : "available",
    )
  }

  const database = getDatabase()
  const json = JSON.stringify(document)
  const now = new Date().toISOString()
  if (publish) {
    database.prepare(`
      UPDATE portfolio_content SET published_json = ?, draft_json = NULL, version = version + 1,
        updated_at = ?, published_at = ? WHERE collection = ?
    `).run(json, now, now, name)
    database.prepare(`
      INSERT INTO portfolio_content_revisions (id, collection, document_json, created_at)
      VALUES (?, ?, ?, ?)
    `).run(randomUUID(), name, json, now)
  } else {
    database.prepare(`
      UPDATE portfolio_content SET draft_json = ?, version = version + 1, updated_at = ? WHERE collection = ?
    `).run(json, now, name)
  }
  return getContentEditor(name)
}

function assertVersion(name: CollectionName, version: number) {
  if (readCollection(name).version !== version) {
    throw new Error("This collection changed in another editor. Reload the page before saving.")
  }
}

export function saveContent<K extends CollectionName>(
  name: K, input: unknown, version: number, publish: boolean,
) {
  return runTransaction(() => {
    assertVersion(name, version)
    return writeContent(name, input, publish)
  })
}

export function restoreContentRevision<K extends CollectionName>(
  name: K, revisionId: string, version: number,
) {
  return runTransaction(() => {
    assertVersion(name, version)
    const row = getDatabase().prepare(`
      SELECT document_json FROM portfolio_content_revisions WHERE collection = ? AND id = ?
    `).get(name, revisionId) as { document_json: string } | undefined
    if (!row) throw new Error("Revision not found.")
    return writeContent(name, JSON.parse(row.document_json), false)
  })
}

export function technologyIconIsReferenced(publicPath: string) {
  return Boolean(getDatabase().prepare(`
    SELECT 1 FROM (
      SELECT published_json AS document FROM portfolio_content WHERE collection = 'technologies'
      UNION ALL SELECT draft_json FROM portfolio_content WHERE collection = 'technologies'
      UNION ALL SELECT document_json FROM portfolio_content_revisions WHERE collection = 'technologies'
    ), json_each(document, '$.technologies') AS tech
    WHERE tech.value ->> 'icon' = ? LIMIT 1
  `).get(publicPath))
}
