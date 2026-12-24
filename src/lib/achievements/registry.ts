import { FiBookOpen, FiClock, FiCode, FiCompass, FiFeather, FiFileText, FiLayers, FiMessageCircle, FiMoon, FiShield, FiSun, FiTerminal, FiUserX, FiZap } from "react-icons/fi"
import { ACHIEVEMENT_TAMPER_EVENT } from "./storage"
import { SSH_ACHIEVEMENT_ID, SSH_CONNECTED_EVENT, SSH_WATCH_EVENT, SSH_WATCH_WINDOW_MS, SSH_CONNECTION_WINDOW_MS } from "./ssh-config"
import type { AchievementDefinition, CustomAchievementHandler } from "./types"

export function createAchievementRegistry(publishedCaseStudyIds: readonly string[] = []): readonly AchievementDefinition[] {
  return [
    {
      id: "inspecting-the-inspector",
      name: "Inspecting the Inspector",
      description: "Find the secret in the developer console. Of course you opened DevTools.",
      hint: "Some secrets aren't visible on the page.",
      icon: FiTerminal,
      rarity: "rare",
      hidden: false,
      trigger: { type: "event", event: "developer_console_secret_found" },
    },
    {
      id: "story-time", name: "Story Time", description: "Read an entire case study. Your attention span is above average.",
      hint: "Every project has a story to tell.",
      icon: FiBookOpen, rarity: "common", hidden: false,
      trigger: { type: "event", event: "case_study_read" },
    },
    {
      id: "lore-master", name: "Lore Master", description: "Read every published case study. There will be an exam.",
      hint: "One story is never enough.",
      icon: FiLayers, rarity: "epic", hidden: false,
      trigger: { type: "collection", event: "case_study_read", ids: [...new Set(publishedCaseStudyIds)] },
    },
    {
      id: "lets-talk", name: "Let's Talk", description: "Send a message or follow a contact link. Congratulations on being social.",
      hint: "Don't be a stranger.",
      icon: FiMessageCircle, rarity: "common", hidden: false,
      trigger: { type: "event", event: "contact_used" },
    },
    {
      id: "open-source-intelligence", name: "Open Source Intelligence", description: "Explore the portfolio's source code. Please ignore the questionable commits.",
      hint: "Curious how all of this works?",
      icon: FiCode, rarity: "uncommon", hidden: false,
      trigger: { type: "event", event: "portfolio_source_opened" },
    },
    {
      id: "lost", name: "Lost?", description: "Find the 404 page. Navigation clearly isn't your strongest skill.",
      hint: "Sometimes getting lost is the right direction.",
      icon: FiCompass, rarity: "uncommon", hidden: false,
      trigger: { type: "event", event: "not_found_viewed" },
    },
    {
      id: "never-gonna-give-you-up", name: "Read the Fine Print", description: "Opened the Privacy Policy. You actually read those things?",
      hint: "Look for the fine print in the footer.",
      icon: FiFileText, rarity: "common", hidden: false,
      trigger: { type: "route", path: "/privacy" },
    },
    {
      id: "cheat-code-accepted", name: "Cheat Code Accepted", description: "Enter the Konami code. Finally, a useful application of your gaming addiction.",
      hint: "Old habits die hard.",
      icon: FiZap, rarity: "epic", hidden: false,
      trigger: { type: "event", event: "konami_activated" },
    },
    {
      id: "no-life", name: "No Life", description: "Spend 30 minutes on this portfolio. Even I don't spend that long here voluntarily.",
      hint: "You really have nowhere else to be?",
      icon: FiClock, rarity: "rare", hidden: false,
      trigger: { type: "duration", event: "website_visible_time", targetMs: 30 * 60 * 1000 },
    },
    {
      id: "whats-sleep-anyway", name: "What's sleep anyway?", description: "Visit between 2 and 5 a.m. local time. Your sleep schedule is a production incident.",
      hint: "Some discoveries are made well past bedtime.",
      icon: FiMoon, rarity: "rare", hidden: false,
      trigger: { type: "event", event: "late_night_visit" },
    },
    {
      id: "let-there-be-light", name: "Let There Be Light", description: "Get flashbanged by light mode. Any resulting retinal damage is not covered by the privacy policy.",
      hint: "Sometimes a change of perspective makes everything brighter.",
      icon: FiSun, rarity: "common", hidden: false,
      trigger: { type: "event", event: "light_mode_selected" },
    },
    {
      id: "nice-try", name: "Nice Try.", description: "Get denied access to the admin panel. Sealy is not impressed by your credentials.",
      hint: "Some doors are guarded for a reason.",
      icon: FiShield, rarity: "rare", hidden: false,
      trigger: { type: "event", event: "admin_access_denied" },
    },
    {
      id: SSH_ACHIEVEMENT_ID, name: "Terminally Online", description: "Connect to the SSH portfolio. Because using a browser is apparently too mainstream.",
      hint: "Not everything worth exploring lives in a browser.",
      icon: FiTerminal, rarity: "rare", hidden: false,
      trigger: { type: "custom", handler: "ssh-portfolio" },
    },
    {
      id: "cheater-cheater", name: "Cheater, Cheater!", description: "Attempt to tamper with your achievements. Imagine cheating for points with no monetary value.",
      hint: "Some shortcuts leave a trace.",
      icon: FiUserX, rarity: "rare", hidden: false,
      trigger: { type: "event", event: ACHIEVEMENT_TAMPER_EVENT },
    },
    {
      id: "touch-grass", name: "Touch Grass.", description: "Unlock every other achievement. The outside world has received several updates since you started.",
      hint: "Leave no stone unturned.",
      icon: FiFeather, rarity: "legendary", hidden: false,
      trigger: { type: "dependencies", all: true },
    },
  ]
}

export const achievementRegistry = createAchievementRegistry()

export function configurePublishedCaseStudies(ids: readonly string[]): void {
  const definition = achievementRegistry.find(item => item.id === "lore-master")!
  definition.trigger = { type: "collection", event: "case_study_read", ids: [...new Set(ids)] }
}

export const customAchievementHandlers: Readonly<Record<string, CustomAchievementHandler>> = {
  "ssh-portfolio": ({ input, progress }) => {
    if (input.type !== "event") return
    if (input.name === SSH_CONNECTED_EVENT) return { unlocked: true }
    if (input.name !== SSH_WATCH_EVENT) return
    const startedAt = input.payload.startedAt
    if (typeof startedAt !== "number" || !Number.isSafeInteger(startedAt) || startedAt <= 0) return
    const custom = progress.custom
    const existing = custom && typeof custom === "object" && !Array.isArray(custom) && "watchingSince" in custom ? custom.watchingSince : undefined
    if (typeof existing === "number" && Number.isSafeInteger(existing) && existing > 0 && existing <= startedAt) {
      if (startedAt - existing < SSH_WATCH_WINDOW_MS) return
      // Renew an expired watch without excluding a connection made just before
      // returning to the browser. The server still limits matches to 30 minutes.
      return { progress: { custom: { watchingSince: Math.max(existing, startedAt - SSH_CONNECTION_WINDOW_MS) } } }
    }
    return { progress: { custom: { watchingSince: startedAt } } }
  },
}
