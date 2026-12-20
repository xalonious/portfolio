import fs from "node:fs"
import path from "node:path"
import { DatabaseSync } from "node:sqlite"
import { getDatabasePath } from "@/lib/cms/config"
import { SSH_CONNECTION_RETENTION_MS } from "@/lib/achievements/ssh-config"
import { migrateSSHConnections } from "./ssh-schema"
import { migratePortfolioContent } from "./content-migration"

type DatabaseGlobal = typeof globalThis & {
  __portfolioDatabase?: DatabaseSync
}

const databaseGlobal = globalThis as DatabaseGlobal
let lastSSHCleanupAt = 0

export function cleanupSSHConnections(database: DatabaseSync, now = Date.now()): void {
  database.prepare("DELETE FROM ssh_achievement_connections WHERE connected_at < ?").run(now - SSH_CONNECTION_RETENTION_MS)
}

export function openDatabase(databasePath = getDatabasePath()) {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true })

  const database = new DatabaseSync(databasePath)
  try {
    const schemaPath = path.join(process.cwd(), "database", "schema.sql")
    database.exec(fs.readFileSync(schemaPath, "utf8"))
    migrateSSHConnections(database)

    const projectColumns = database.prepare("PRAGMA table_info(projects)").all()

    if (projectColumns.some((column) => column.name === "live_url")) {
      database.exec("ALTER TABLE projects DROP COLUMN live_url")
    }

    migratePortfolioContent(database)
    return database
  } catch (error) {
    database.close()
    throw error
  }
}

export function getDatabase() {
  if (!databaseGlobal.__portfolioDatabase) {
    databaseGlobal.__portfolioDatabase = openDatabase()
  }

  const now = Date.now()
  if (now - lastSSHCleanupAt >= 60 * 60 * 1000) {
    lastSSHCleanupAt = now
    try { cleanupSSHConnections(databaseGlobal.__portfolioDatabase, now) }
    catch { console.warn("[ssh-achievements] Connection cleanup unavailable; will retry on later activity.") }
  }

  return databaseGlobal.__portfolioDatabase
}

export function runTransaction<T>(callback: () => T, mode: "IMMEDIATE" | "DEFERRED" = "IMMEDIATE") {
  const database = getDatabase()
  database.exec(mode === "IMMEDIATE" ? "BEGIN IMMEDIATE" : "BEGIN DEFERRED")

  try {
    const result = callback()
    database.exec("COMMIT")
    return result
  } catch (error) {
    database.exec("ROLLBACK")
    throw error
  }
}
