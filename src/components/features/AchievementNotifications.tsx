"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"
import { getAchievementRuntime, listenForAchievementStorage, updatePublishedCaseStudies } from "@/lib/achievements"
import { trackVisibleTime } from "@/lib/achievements/activity"
import { watchSSHPortfolio } from "@/lib/achievements/ssh"
import { SSH_ACHIEVEMENT_ID } from "@/lib/achievements/ssh-config"
import { installAchievementConsole } from "@/lib/achievements/console"
import { installAchievementDevtools } from "@/lib/achievements/devtools"
import { createAchievementSound } from "@/lib/achievement-sound"
import type { AchievementEngine } from "@/lib/achievements/engine"
import type { AchievementNotificationQueue } from "@/lib/achievements/notifications"
import { achievementRarityColors } from "@/lib/achievements/presentation"
import { useAchievementPanel } from "./AchievementPanel"
import { usePrivacyPreferences } from "./PrivacyConsent"
import { useTouchGrassCinematic } from "./TouchGrassCinematicProvider"
import styles from "./AchievementNotifications.module.css"

const NOTIFICATION_MS = 4_500
const TOUCH_GRASS_NOTICE_MS = 2_500

function NotificationHost({ engine, queue }: { engine: AchievementEngine; queue: AchievementNotificationQueue }) {
  const { openPanel, closePanel } = useAchievementPanel()
  const { isPlaying, launch } = useTouchGrassCinematic()
  const notifications = useSyncExternalStore(queue.subscribe, queue.getSnapshot, queue.getServerSnapshot)
  const active = notifications[0]
  const sound = useRef<ReturnType<typeof createAchievementSound> | null>(null)
  const lastPlayed = useRef<(typeof notifications)[number] | null>(null)

  useEffect(() => {
    const player = createAchievementSound()
    sound.current = player
    const stopListening = player.listen()
    return () => {
      stopListening()
      player.dispose()
      sound.current = null
    }
  }, [engine])

  useEffect(() => {
    if (!active || isPlaying) return
    const id = active.achievement.id
    if (lastPlayed.current !== active) {
      sound.current?.play()
      lastPlayed.current = active
    }
    const timer = setTimeout(() => {
      if (id === "touch-grass") {
        closePanel()
        if (launch("achievement")) queue.complete(id)
      } else queue.complete(id)
    }, id === "touch-grass" ? TOUCH_GRASS_NOTICE_MS : NOTIFICATION_MS)
    return () => clearTimeout(timer)
  }, [active, queue, isPlaying, launch, closePanel])

  const achievement = active?.achievement
  const Icon = achievement?.icon

  return (
    <div className={styles.viewport} role="status" aria-live="polite" aria-atomic="true">
      {!isPlaying && achievement && Icon && (
        <button
          key={achievement.id}
          type="button"
          onClick={openPanel}
          aria-label={`${achievement.name} unlocked. Open achievements`}
          aria-haspopup="dialog"
          className={styles.notification}
          style={{ borderLeftColor: achievementRarityColors[achievement.rarity] }}
        >
          <span className={styles.icon} style={{ color: achievementRarityColors[achievement.rarity] }} aria-hidden="true">
            <Icon size={23} />
          </span>
          <span className="min-w-0 flex-1">
            <span className={`${styles.label} block`}>Achievement Unlocked</span>
            <span className="mt-1 block font-display text-base font-semibold leading-snug text-foreground">{achievement.name}</span>
            <span className={`${styles.description} block`}>{achievement.description}</span>
          </span>
          <span className="sr-only">{achievement.rarity}</span>
        </button>
      )}
    </div>
  )
}

function LateNightVisitTracker({ engine }: { engine: AchievementEngine }) {
  const unlocked = useSyncExternalStore(engine.subscribe, () => engine.isUnlocked("whats-sleep-anyway"), () => false)

  useEffect(() => {
    if (unlocked) return
    const check = () => {
      if (document.visibilityState !== "visible" || document.querySelector("[data-preloader]")) return
      const hour = new Date().getHours()
      if (hour >= 2 && hour < 5 && !engine.isUnlocked("whats-sleep-anyway")) {
        engine.emit("late_night_visit")
      }
    }
    document.addEventListener("click", check, { passive: true })
    document.addEventListener("scroll", check, { passive: true, capture: true })
    document.addEventListener("keydown", check)
    return () => {
      document.removeEventListener("click", check)
      document.removeEventListener("scroll", check, true)
      document.removeEventListener("keydown", check)
    }
  }, [engine, unlocked])

  return null
}

function WebsiteTimeTracker({ engine }: { engine: AchievementEngine }) {
  const unlocked = useSyncExternalStore(engine.subscribe, () => engine.isUnlocked("no-life"), () => false)
  useEffect(() => {
    if (unlocked) return
    let discardingElapsed = false
    const startClock = () => trackVisibleTime(milliseconds => {
      if (discardingElapsed || engine.isUnlocked("no-life")) return
      engine.emit("website_visible_time", { milliseconds })
      if (engine.isUnlocked("no-life")) stopClock()
    })
    let stopClock = startClock()
    const unsubscribeReset = engine.onReset(() => {
      discardingElapsed = true
      stopClock()
      discardingElapsed = false
      stopClock = startClock()
    })
    return () => { unsubscribeReset(); stopClock() }
  }, [engine, unlocked])
  return null
}

function SSHConnectionTracker({ engine }: { engine: AchievementEngine }) {
  const unlocked = useSyncExternalStore(engine.subscribe, () => engine.isUnlocked(SSH_ACHIEVEMENT_ID), () => false)
  useEffect(() => {
    if (unlocked) return
    let stopWatching = watchSSHPortfolio(engine)
    const unsubscribeReset = engine.onReset(() => {
      stopWatching()
      stopWatching = watchSSHPortfolio(engine)
    })
    return () => { unsubscribeReset(); stopWatching() }
  }, [engine, unlocked])
  return null
}

export function AchievementNotifications({ publishedCaseStudyIds }: { publishedCaseStudyIds: readonly string[] }) {
  const pathname = usePathname()
  const preferences = usePrivacyPreferences()
  const achievementsAllowed = preferences?.achievements === true
  const [runtime, setRuntime] = useState<ReturnType<typeof getAchievementRuntime>>()

  useEffect(() => {
    updatePublishedCaseStudies(publishedCaseStudyIds)
    const current = getAchievementRuntime()
    setRuntime(current)
    if (!current) return
    const removeConsole = installAchievementConsole()
    const removeDevtools = installAchievementDevtools()
    const stopWatchingStorage = listenForAchievementStorage(current.engine)
    return () => {
      removeConsole()
      removeDevtools()
      stopWatchingStorage()
    }
  }, [publishedCaseStudyIds, achievementsAllowed])

  useEffect(() => {
    if (achievementsAllowed) runtime?.engine.visitRoute(pathname)
  }, [pathname, runtime, achievementsAllowed])

  if (!achievementsAllowed || !runtime) return null
  return (
    <>
      <LateNightVisitTracker engine={runtime.engine} />
      <WebsiteTimeTracker engine={runtime.engine} />
      {preferences?.ssh && <SSHConnectionTracker engine={runtime.engine} />}
      <NotificationHost engine={runtime.engine} queue={runtime.notifications} />
    </>
  )
}
