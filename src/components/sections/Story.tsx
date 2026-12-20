"use client"

import { motion } from "framer-motion"
import { useEffect, useState } from "react"
import { ContributionSnake } from "@/components/sections/ContributionSnake"
import type { GitHubStats } from "@/lib/github-stats"
import type { Technology } from "@/lib/cms/content-schema"

const numberFormat = new Intl.NumberFormat("en-US", { useGrouping: false })

export function Story({ codingYears, primaryStack }: { codingYears: number; primaryStack: Technology[] }) {
  const [githubStats, setGithubStats] = useState<GitHubStats>({ projects: null, contributions: null })

  useEffect(() => {
    const controller = new AbortController()

    async function loadStats() {
      try {
        const response = await fetch("/api/github-stats", { signal: controller.signal })
        if (!response.ok) return
        const stats: GitHubStats = await response.json()
        if (!controller.signal.aborted) setGithubStats(stats)
      } catch {

      }
    }

    void loadStats()
    return () => controller.abort()
  }, [])

  const formatCount = (value: number | null) => value === null ? "—" : `${numberFormat.format(value)}+`

  return (
    <section id="about" className="py-20 sm:py-28 px-6 scroll-mt-24 border-t light:border-border">
      <div className="max-w-6xl mx-auto">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="text-xs uppercase tracking-[0.2em] light:text-primary-ink font-medium mb-2"
        >
          Background
        </motion.p>

        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="font-display text-4xl sm:text-5xl font-bold light:text-foreground mb-14"
        >
          The story so far
        </motion.h2>

        <div className="grid lg:grid-cols-[1fr_1fr] gap-16 lg:gap-24 items-start">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="space-y-6 light:text-muted-foreground text-lg leading-relaxed"
          >
            <p>
              I&apos;m a <span className="light:text-foreground font-medium">self-taught full-stack developer</span>{" "}who
              builds modern web applications end to end, from interfaces that feel good to use
              to backends that don&apos;t fall over.
            </p>
            <p>
              <span className="light:text-foreground font-medium">TypeScript</span>{" "}is at the
              center of most of my work, especially with React and Node.js. But I&apos;m not
              married to one stack. I pick the language and tools that actually fit the problem,
              whether that&apos;s a web app, a CLI tool, or something a client didn&apos;t even
              know they needed.
            </p>
            <p>
              I&apos;m also a little obsessed with{" "}
              <span className="light:text-foreground font-medium">automation</span>. If something
              is repetitive, slow, or error-prone, odds are I&apos;ve already turned it into a
              script, integration, or workflow that runs itself while I do something more
              interesting.
            </p>
            <div className="pt-4 grid grid-cols-3 gap-6 border-t light:border-border">
              {[
                { value: `${codingYears}+`, label: "Years coding", title: "Coding since October 23, 2018" },
                { value: formatCount(githubStats.projects), label: "Projects", title: "GitHub repositories I own, excluding forks" },
                { value: formatCount(githubStats.contributions), label: "GitHub contributions", title: "All-time GitHub contributions, including commits, pull requests, reviews, and other qualifying activity" },
              ].map((stat) => (
                <div key={stat.label} title={stat.title}>
                  <p className="font-display text-2xl sm:text-3xl font-bold light:text-foreground lining-nums tabular-nums" aria-label={`${stat.label}: ${stat.value === "—" ? "unavailable" : stat.value}`}>{stat.value}</p>
                  <p className="text-xs light:text-muted-foreground uppercase tracking-wider mt-1 break-words">{stat.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="space-y-10"
          >
            <div>
              <p className="text-xs uppercase tracking-[0.2em] light:text-muted-foreground mb-5">What I do</p>
              <ul className="space-y-0 divide-y light:divide-border">
                {[
                  { index: "01", label: "Full-Stack Web Development" },
                  { index: "02", label: "UI & UX Design" },
                  { index: "03", label: "API Design & Architecture" },
                  { index: "04", label: "Self-Hosted Infrastructure" },
                  { index: "05", label: "Automation & Integrations" },
                ].map((item) => (
                  <li key={item.index} className="flex items-center gap-4 py-3.5">
                    <span className="text-[10px] light:text-primary-ink font-mono w-5 shrink-0">{item.index}</span>
                    <span className="light:text-foreground text-sm font-medium">{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
            {primaryStack.length > 0 && <div>
              <p className="text-xs uppercase tracking-[0.2em] light:text-muted-foreground mb-5">Primary stack</p>
              <div className="flex flex-wrap gap-2">
                {primaryStack.map((tech) => (
                  <span
                    key={tech.id}
                    className="max-w-full break-words px-3 py-1.5 rounded-sm border light:border-border light:bg-card text-xs light:text-foreground font-medium"
                  >
                    {tech.shortName ?? tech.name}
                  </span>
                ))}
              </div>
            </div>}

          </motion.div>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-14"
        >
          <ContributionSnake />
        </motion.div>

      </div>
    </section>
  )
}
