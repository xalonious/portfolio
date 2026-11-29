import { SSH_VISITOR_TOKEN_KEY } from "./achievements/ssh-config"
import { ACHIEVEMENT_STORAGE_KEY, clearStoredSSHMatchingProgress } from "./achievements/storage"
import {
  LEGACY_SEALY_MODE_STORAGE_KEY, SEALY_COMPANION_STORAGE_KEY, SEALY_REVEAL_STORAGE_KEY,
  THEME_STORAGE_KEY, readThemePreference,
} from "./sealy-mode-preferences"

export const PRIVACY_PREFERENCES_KEY = "whoisxander:privacy"
export const PRIVACY_PREFERENCES_DAYS = 180

export type PrivacyChoices = { achievements: boolean; ssh: boolean }
type PrivacyPreferences = Readonly<PrivacyChoices & { version: 1; expiresAt: number }>

export function readPrivacyPreferences(raw: string | null): PrivacyPreferences | null {
  try {
    const value = JSON.parse(raw ?? "null")
    if (value?.version !== 1 || !Number.isFinite(value.expiresAt) || value.expiresAt <= Date.now()
      || typeof value.achievements !== "boolean" || typeof value.ssh !== "boolean"
      || (value.ssh && !value.achievements)) return null
    return value
  } catch {
    return null
  }
}

let preferences: PrivacyPreferences | null | undefined
let expiryTimer: number | undefined
const subscribers = new Set<() => void>()

export const getServerPrivacyPreferences = () => undefined

export function getPrivacyPreferences(): PrivacyPreferences | null {
  if (typeof window === "undefined") return null
  if (preferences === undefined) {
    try { preferences = readPrivacyPreferences(window.localStorage.getItem(PRIVACY_PREFERENCES_KEY)) }
    catch { preferences = null }
  }
  return preferences && preferences.expiresAt > Date.now() ? preferences : null
}

export function hasAchievementConsent(): boolean {
  return getPrivacyPreferences()?.achievements === true
}

export function hasSSHAchievementConsent(): boolean {
  return getPrivacyPreferences()?.ssh === true
}

function clearDisabledStorage() {
  const current = getPrivacyPreferences()
  if (current?.ssh) return
  try {
    const storage = window.localStorage
    storage.removeItem(SSH_VISITOR_TOKEN_KEY)
    if (current?.achievements) {
      clearStoredSSHMatchingProgress(storage)
      return
    }
    storage.removeItem(ACHIEVEMENT_STORAGE_KEY)
    storage.removeItem(LEGACY_SEALY_MODE_STORAGE_KEY)
    storage.removeItem(SEALY_COMPANION_STORAGE_KEY)
    storage.removeItem(SEALY_REVEAL_STORAGE_KEY)
    const theme = readThemePreference(storage.getItem(THEME_STORAGE_KEY))
    if (theme.sealy) storage.setItem(THEME_STORAGE_KEY, JSON.stringify({ ...theme, sealy: false }))
  } catch {}
}

function scheduleExpiry() {
  window.clearTimeout(expiryTimer)
  const current = getPrivacyPreferences()
  if (!current || !subscribers.size) return
  const delay = Math.min(current.expiresAt - Date.now(), 2_147_483_647)
  expiryTimer = window.setTimeout(() => {
    if (getPrivacyPreferences()) scheduleExpiry()
    else notify()
  }, delay)
}

function notify() {
  clearDisabledStorage()
  scheduleExpiry()
  subscribers.forEach(listener => listener())
}

function onStorage(event: StorageEvent) {
  if (event.key !== PRIVACY_PREFERENCES_KEY && event.key !== null) return
  try {
    if (event.storageArea !== window.localStorage) return
    preferences = readPrivacyPreferences(window.localStorage.getItem(PRIVACY_PREFERENCES_KEY))
  } catch { return }
  notify()
}

export function subscribeToPrivacyPreferences(listener: () => void): () => void {
  subscribers.add(listener)
  if (subscribers.size === 1) {
    window.addEventListener("storage", onStorage)
    clearDisabledStorage()
    scheduleExpiry()
  }
  return () => {
    subscribers.delete(listener)
    if (!subscribers.size) {
      window.removeEventListener("storage", onStorage)
      window.clearTimeout(expiryTimer)
    }
  }
}

export function savePrivacyChoices({ achievements, ssh }: PrivacyChoices): void {
  preferences = {
    version: 1,
    achievements,
    ssh: achievements && ssh,
    expiresAt: Date.now() + PRIVACY_PREFERENCES_DAYS * 24 * 60 * 60 * 1000,
  }
  try { window.localStorage.setItem(PRIVACY_PREFERENCES_KEY, JSON.stringify(preferences)) } catch {}
  notify()
}
