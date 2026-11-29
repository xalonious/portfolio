"use client"

import Link from "next/link"
import { FiChevronUp } from "react-icons/fi"
import { emitAchievementEvent } from "@/lib/achievements"
import { useSealyMode } from "@/components/features/useSealyMode"
import { useOpenPrivacySettings } from "@/components/features/PrivacyConsent"

const footerHoverClass = "transition-colors duration-200 hover:text-primary-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"

export function Footer() {
  const { active: sealyActive } = useSealyMode()
  const openPrivacySettings = useOpenPrivacySettings()
  return (
    <footer className="border-t light:border-border light:bg-card">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-5 px-6 py-8 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-x-8 sm:py-9">
        <div className="col-span-2 sm:col-span-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-sm light:text-muted-foreground">
              {sealyActive ? (
                <>Made by <Link href="/" className={`font-medium ${footerHoverClass}`}>Xander</Link>. Supervised by Sealy.</>
              ) : (
                <>
                  Made with <span className="light:text-primary-ink" aria-label="love">♥</span> by{" "}
                  <Link href="/" className={`font-medium light:text-foreground ${footerHoverClass}`}>Xander</Link>
                </>
              )}
            </p>
            <p className="text-xs text-foreground/70">© {new Date().getFullYear()}</p>
          </div>
          <nav aria-label="Code links" className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-foreground/75">
            <Link
              href="https://github.com/xalonious"
              onClick={() => emitAchievementEvent("contact_used")}
              target="_blank"
              rel="noreferrer"
              className={footerHoverClass}
            >
              GitHub
            </Link>
            <Link
              href="https://github.com/xalonious/portfolio"
              onClick={() => emitAchievementEvent("portfolio_source_opened")}
              target="_blank"
              rel="noreferrer"
              className={footerHoverClass}
            >
              Source code
            </Link>
          </nav>
        </div>

        <nav aria-label="Privacy" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-foreground/85 sm:gap-x-5">
          <Link href="/privacy" className={footerHoverClass}>
            Privacy policy
          </Link>
          <button type="button" onClick={openPrivacySettings} className={footerHoverClass} aria-haspopup="dialog">
            Privacy settings
          </button>
        </nav>

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          title="Back to top"
          className={`grid size-11 place-items-center rounded-sm text-foreground/75 ${footerHoverClass}`}
        >
          <FiChevronUp size={15} aria-hidden="true" />
        </button>
      </div>
    </footer>
  )
}
