"use client"

import Link from "next/link"
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { FiX } from "react-icons/fi"
import {
  getPrivacyPreferences, getServerPrivacyPreferences, savePrivacyChoices,
  subscribeToPrivacyPreferences, type PrivacyChoices,
} from "@/lib/privacy-preferences"

const PrivacySettingsContext = createContext<(() => void) | undefined>(undefined)
const optionalOff: PrivacyChoices = { achievements: false, ssh: false }
const optionalOn: PrivacyChoices = { achievements: true, ssh: true }
const buttonClass = "min-h-11 rounded-sm border border-border bg-background px-3.5 py-2 text-xs font-semibold transition-colors hover:border-primary hover:text-primary-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"

export function usePrivacyPreferences() {
  return useSyncExternalStore(subscribeToPrivacyPreferences, getPrivacyPreferences, getServerPrivacyPreferences)
}

export function useOpenPrivacySettings() {
  const open = useContext(PrivacySettingsContext)
  if (!open) throw new Error("PrivacyConsentProvider is missing")
  return open
}

function PrivacySettings({ initial, onClose }: { initial: PrivacyChoices; onClose: () => void }) {
  const [choices, setChoices] = useState(initial)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const opener = document.activeElement
    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  function apply(next: PrivacyChoices) {
    savePrivacyChoices(next)
    onClose()
  }

  return (
    <dialog ref={ref} aria-labelledby="privacy-settings-title" aria-describedby="privacy-settings-description"
      className="fixed m-auto max-h-[calc(100dvh-2rem)] w-[min(29rem,calc(100vw-2rem))] max-w-none overflow-y-auto overscroll-contain rounded-sm border border-border bg-card p-5 text-foreground shadow-2xl backdrop:bg-[var(--overlay)] backdrop:backdrop-blur-[3px] sm:p-6"
      data-lenis-prevent
      onCancel={event => { event.preventDefault(); onClose() }}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="privacy-settings-title" className="font-display text-2xl font-semibold">Privacy settings</h2>
          <p id="privacy-settings-description" className="mt-2 text-sm leading-relaxed text-foreground/80">
            Achievements are disabled until you allow achievement storage. Turning an option off clears its saved data from this browser.{" "}
            <Link href="/privacy#browser-storage" onClick={onClose} className="text-primary-ink underline underline-offset-4 hover:text-foreground">Privacy policy</Link>
          </p>
        </div>
        <button type="button" autoFocus onClick={onClose} aria-label="Close privacy settings"
          className="grid size-9 shrink-0 place-items-center rounded-sm border border-border hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <FiX size={18} aria-hidden="true" />
        </button>
      </div>

      <fieldset className="mt-5 divide-y divide-border border-y border-border">
        <legend className="sr-only">Optional browser storage</legend>
        <label className="flex cursor-pointer items-start gap-3 py-4">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={choices.achievements}
            onChange={event => setChoices({ achievements: event.target.checked, ssh: event.target.checked && choices.ssh })} />
          <span>
            <span className="block text-sm font-semibold">Achievement progress</span>
            <span className="mt-1 block text-xs leading-relaxed text-foreground/80">Track your progress and remember the achievements you unlock in this browser.</span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 py-4 has-disabled:cursor-default has-disabled:opacity-65">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={choices.ssh} disabled={!choices.achievements}
            onChange={event => setChoices({ ...choices, ssh: event.target.checked })} />
          <span>
            <span className="block text-sm font-semibold">SSH achievement matching</span>
            <span className="mt-1 block text-xs leading-relaxed text-foreground/80">Use a random identifier to match an SSH visit to this browser. Requires achievement progress.</span>
          </span>
        </label>
      </fieldset>

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className={buttonClass} onClick={() => apply(choices)}>Save choices</button>
        <button type="button" className={buttonClass} onClick={() => apply(optionalOff)}>Reject optional</button>
      </div>
    </dialog>
  )
}

export function PrivacyConsentProvider({ children }: { children: ReactNode }) {
  const preferences = usePrivacyPreferences()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const openSettings = useCallback(() => setSettingsOpen(true), [])

  return (
    <PrivacySettingsContext.Provider value={openSettings}>
      {children}
      {preferences === null && (
        <aside aria-labelledby="privacy-banner-title" data-lenis-prevent
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[90] max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-sm border border-border bg-card p-4 text-foreground shadow-2xl sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-md sm:p-5">
          <h2 id="privacy-banner-title" className="font-display text-xl font-semibold">Privacy choices</h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground/80">
            This portfolio uses optional browser storage to save achievement progress and match SSH visits to this browser.
            Without your consent, the achievements system is disabled.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-foreground/80">
            You can change or withdraw your consent anytime through <strong>Privacy settings</strong> in the footer.{" "}
            <Link href="/privacy#browser-storage" className="text-primary-ink underline underline-offset-4 hover:text-foreground">Privacy policy</Link>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={() => savePrivacyChoices(optionalOn)}>Accept all</button>
            <button type="button" className={buttonClass} onClick={() => savePrivacyChoices(optionalOff)}>Reject optional</button>
            <button type="button" className={buttonClass} onClick={openSettings} aria-haspopup="dialog">Customize</button>
          </div>
        </aside>
      )}
      {settingsOpen && <PrivacySettings initial={preferences ?? optionalOff} onClose={() => setSettingsOpen(false)} />}
    </PrivacySettingsContext.Provider>
  )
}
