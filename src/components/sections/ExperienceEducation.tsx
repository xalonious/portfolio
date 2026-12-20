"use client"

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { FaArrowUpRightFromSquare, FaBriefcase, FaGraduationCap } from "react-icons/fa6"
import type { PublishedPortfolio, PublicExperience } from "@/lib/cms/published-content"
import type { Education } from "@/lib/cms/content-schema"

const tabs = [
  { id: "experience", label: "Experience", icon: FaBriefcase },
  { id: "education", label: "Education", icon: FaGraduationCap },
] as const
type Tab = typeof tabs[number]["id"]

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export function formatPortfolioDate(date: string) {
  const [year, month] = date.split("-")
  return month ? `${monthNames[Number(month) - 1]} ${year}` : year
}

function DateRange({ start, end }: { start: string; end?: string | null }) {
  return (
    <span>
      <time dateTime={start}>{formatPortfolioDate(start)}</time>
      {" — "}{end ? <time dateTime={end}>{formatPortfolioDate(end)}</time> : "Present"}
    </span>
  )
}

function EntryHeader({ entry }: { entry: PublicExperience | Education }) {
  const experience = "title" in entry
  const Icon = experience ? FaBriefcase : FaGraduationCap
  return (
    <header className="flex items-start gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-border bg-background text-primary-ink">
        <Icon aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h3 className="break-words font-display text-xl font-bold sm:text-2xl">{experience ? entry.title : entry.degree}</h3>
        <p className="mt-1 text-sm font-medium text-primary-ink">{experience ? entry.company : entry.institution}</p>
        <p className="mt-1.5 text-sm text-foreground/75">
          <DateRange start={entry.startDate} end={entry.endDate} />
          {experience && entry.employmentType && <span> · {entry.employmentType}</span>}
          {!experience && entry.specialisation && <span> · {entry.specialisation}</span>}
        </p>
      </div>
    </header>
  )
}

function ExperienceEntry({ entry }: { entry: PublicExperience }) {
  return (
    <article className="space-y-5 rounded-lg border border-border bg-card p-4 sm:p-7">
      <EntryHeader entry={entry} />
      <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/80">{entry.description}</p>
      {entry.statistics.length > 0 && (
        <dl aria-label="Statistics" className="grid grid-cols-2 gap-2 sm:gap-3">
          {entry.statistics.map(stat => (
            <div key={stat.id} className="flex min-w-0 flex-col-reverse rounded-lg border border-border bg-background p-3 sm:p-4">
              <dt className="mt-1 break-words text-xs text-foreground/75 sm:text-sm">{stat.label}</dt>
              <dd className="break-words font-display text-xl font-bold tabular-nums sm:text-2xl">{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {entry.achievements.length > 0 && (
        <section>
          <h4 className="text-xs font-medium uppercase tracking-[0.16em] text-primary-ink">Selected achievements</h4>
          <ul className="mt-3 space-y-3">
            {entry.achievements.map(achievement => (
              <li key={achievement.id} className="flex gap-3 text-sm leading-relaxed">
                <FaArrowUpRightFromSquare aria-hidden="true" className="mt-1.5 size-2.5 shrink-0 text-primary-ink" />
                <div className="min-w-0 break-words">
                  <p className="font-semibold">{achievement.title}</p>
                  <p className="whitespace-pre-line text-foreground/80">{achievement.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {entry.technologies.length > 0 && (
        <ul aria-label="Technologies used" className="flex flex-wrap gap-2 border-t border-border pt-4">
          {entry.technologies.map(tech => (
            <li key={tech.id} className="max-w-full break-words rounded-sm border border-border px-2.5 py-1 text-xs">
              {tech.name}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

export function ExperienceEducation({ experiences, education }: Pick<PublishedPortfolio, "experiences" | "education">) {
  const id = useId()
  const buttons = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({})
  const activePanel = useRef<HTMLDivElement>(null)
  const [selection, setSelection] = useState<Tab | null>(null)
  const [panelHeight, setPanelHeight] = useState<number>()
  const active = selection ?? (experiences.length ? "experience" : "education")
  const hasContent = experiences.length > 0 || education.length > 0

  useLayoutEffect(() => {
    const panel = activePanel.current
    if (!hasContent || !panel) return

    const observer = new ResizeObserver(([entry]) => {
      setPanelHeight(entry.borderBoxSize[0].blockSize)
    })
    observer.observe(panel, { box: "border-box" })
    return () => observer.disconnect()
  }, [active, hasContent])

  function selectTab(tab: Tab) {
    if (tab !== active) setSelection(tab)
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, current: Tab) {
    let next: Tab
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
        next = current === "experience" ? "education" : "experience"
        break
      case "Home": next = "experience"; break
      case "End": next = "education"; break
      default: return
    }
    event.preventDefault()
    selectTab(next)
    buttons.current[next]?.focus()
  }

  if (!hasContent) return null

  return (
    <section id="journey" aria-labelledby={`${id}-heading`} className="scroll-mt-24 border-y border-border px-6 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] light:text-primary-ink">The Journey</p>
        <h2 id={`${id}-heading`} className="font-display text-4xl font-bold sm:text-5xl">Experience &amp; Education.</h2>
        <p className="mt-4 text-sm text-foreground/75 sm:text-base">Where I&apos;ve worked, what I&apos;ve learned, and how I&apos;ve grown along the way.</p>
        <div className="mt-8">
          <div role="tablist" aria-labelledby={`${id}-heading`} className="grid grid-cols-2 gap-4">
            {tabs.map(({ id: tab, label, icon: Icon }) => (
              <button key={tab} type="button" ref={element => { buttons.current[tab] = element }}
                role="tab" id={`${id}-${tab}`} aria-controls={`${id}-${tab}-panel`}
                aria-selected={active === tab} tabIndex={active === tab ? 0 : -1}
                onClick={() => selectTab(tab)} onKeyDown={event => onTabKey(event, tab)}
                className={`flex items-center justify-center gap-2 border-b-2 px-2 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary ${active === tab ? "border-primary text-foreground" : "border-border text-foreground/65 hover:text-foreground"}`}>
                <Icon aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          <div className="journey-viewport mt-4" style={{ height: panelHeight }}>
            <div className="journey-track" data-active={active}>
              {tabs.map(({ id: tab }) => {
                const isActive = active === tab
                return (
                  <div key={tab} ref={isActive ? activePanel : undefined}
                    role="tabpanel" tabIndex={isActive ? 0 : -1} id={`${id}-${tab}-panel`}
                    aria-labelledby={`${id}-${tab}`} inert={!isActive} aria-hidden={!isActive}
                    className="min-w-0 space-y-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
                    {tab === "experience" ? (
                      experiences.length
                        ? experiences.map(entry => <ExperienceEntry key={entry.id} entry={entry} />)
                        : <p className="py-4 text-sm text-foreground/75">No experience entries yet.</p>
                    ) : (
                      education.length ? education.map(entry => (
                        <article key={entry.id} className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-7">
                          <EntryHeader entry={entry} />
                          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/80">{entry.description}</p>
                        </article>
                      )) : <p className="py-4 text-sm text-foreground/75">No education entries yet.</p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
