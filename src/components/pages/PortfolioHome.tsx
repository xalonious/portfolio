"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import Image from "next/image"
import { TechRadar } from "@/components/sections/TechRadar"
import { ProjectList } from "@/components/sections/ProjectList"
import { ContactSection } from "@/components/sections/ContactSection"
import { Story } from "@/components/sections/Story"
import { ExperienceEducation } from "@/components/sections/ExperienceEducation"
import type { PublishedPortfolio } from "@/lib/cms/published-content"
import { ScrambleText } from "@/components/ui/ScrambleText"
import { PrimaryButton, GhostButton } from "@/components/ui/MagneticButton"
import { DiscordStatus } from "@/components/ui/DiscordStatus"
import { TransitionLink } from "@/components/ui/TransitionLink"
import type { Project } from "@/lib/project-types"
import { useCodingYears } from "@/hooks/useCodingYears"
import { FaCheck, FaRegCopy } from "react-icons/fa"
import { copySSHCommand, getSSHPortfolioCommand, SSH_PORTFOLIO_COMMAND } from "@/lib/achievements/ssh-command"
import { subscribeToPrivacyPreferences } from "@/lib/privacy-preferences"

function TerminalHint({ className = "" }: { className?: string }) {
  const [command, setCommand] = useState(SSH_PORTFOLIO_COMMAND)
  const [copied, setCopied] = useState(false)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    const refreshCommand = () => setCommand(getSSHPortfolioCommand())
    const unsubscribe = subscribeToPrivacyPreferences(refreshCommand)
    refreshCommand()
    return () => {
      mounted.current = false
      unsubscribe()
      if (feedbackTimer.current !== undefined) clearTimeout(feedbackTimer.current)
    }
  }, [])

  async function copyCommand() {
    if (!await copySSHCommand(command) || !mounted.current) return
    if (feedbackTimer.current !== undefined) clearTimeout(feedbackTimer.current)
    setCopied(true)
    feedbackTimer.current = setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className={`text-[11px] leading-relaxed light:text-muted-foreground ${className}`}>
      <p>psst... terminal wizard? check out the ssh version:</p>
      <div className="mt-1 inline-flex max-w-full overflow-hidden rounded-sm border light:border-border/70 light:bg-card/60">
        <code className="min-w-0 break-words px-2 py-1 font-mono light:text-foreground">
          {command}
        </code>
        <button
          type="button"
          onClick={copyCommand}
          className="flex min-h-6 w-7 shrink-0 items-center justify-center border-l light:border-border/70 light:text-muted-foreground transition-colors duration-200 light:hover:text-foreground"
          aria-label="Copy SSH command"
          title={copied ? "Copied" : "Copy"}
        >
          {copied ? (
            <FaCheck className="h-3 w-3" aria-hidden />
          ) : (
            <FaRegCopy className="h-3 w-3" aria-hidden />
          )}
        </button>
      </div>
    </div>
  )
}

export function PortfolioHome({
  featuredProjects,
  initialCodingYears,
  content,
}: {
  featuredProjects: Project[]
  initialCodingYears: number
  content: PublishedPortfolio
}) {
  const codingYears = useCodingYears(initialCodingYears)

  return (
    <div className="min-h-screen light:text-foreground" style={{ backgroundColor: "var(--background)" }}>
      <section className="relative min-h-screen flex flex-col justify-center px-6 pt-28 pb-20 max-w-6xl mx-auto">

        <div className="grid lg:grid-cols-[1fr_auto] gap-16 items-end">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-xs uppercase tracking-[0.2em] light:text-primary-ink font-medium mb-6"
            >
              Full-Stack Developer & Designer
            </motion.p>
            <h1 className="font-display text-[clamp(3.5rem,10vw,8rem)] font-black leading-[0.9] tracking-tight light:text-foreground mb-8">
              <ScrambleText
                text="Xander"
                delay={2200}
                duration={900}
              />
            </h1>
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.5, delay: 0.3, ease: "easeOut" }}
              style={{ originX: 0 }}
              className="block h-[2px] w-16 light:bg-primary mb-8"
            />
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-lg sm:text-xl light:text-muted-foreground max-w-lg leading-relaxed"
            >
              I build things for the web. Self-taught, full-stack,{" "}
              <em className="font-display italic light:text-foreground not-italic">
                {codingYears} years in
              </em>
              {" "}and still hooked.
            </motion.p>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              <DiscordStatus />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.65 }}
              className="flex flex-wrap gap-4 mt-6"
            >
              <PrimaryButton
                onClick={() => document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" })}
              >
                View my work
              </PrimaryButton>
              <GhostButton
                onClick={() => document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" })}
              >
                Get in touch
              </GhostButton>
            </motion.div>
          </div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="hidden lg:flex flex-col items-end gap-4"
          >
            <div className="w-52 rotate-[2deg] rounded-sm overflow-hidden border light:border-border shadow-md">
              <div className="relative w-full h-64">
                <Image src="/headshot.png" alt="Xander" fill sizes="208px" className="object-cover" />
              </div>
              <div className="light:bg-card px-3 py-2 text-xs light:text-muted-foreground font-medium">
                It me 👋
              </div>
            </div>
            <div className="w-40 -rotate-[3deg] rounded-sm overflow-hidden border light:border-border shadow-md self-start ml-8">
              <div className="relative w-full h-36">
                <Image src="/cat.png" alt="My cat" fill sizes="160px" className="object-cover" />
              </div>
              <div className="light:bg-card px-3 py-2 text-xs light:text-muted-foreground font-medium">
                CTO 🐱
              </div>
            </div>
          </motion.div>
        </div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 left-6 text-xs light:text-muted-foreground tracking-widest uppercase hidden sm:block"
        >
          Scroll ↓
        </motion.p>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 right-6 hidden max-w-sm text-right sm:block"
        >
          <TerminalHint />
        </motion.div>
      </section>
      <Story codingYears={codingYears} primaryStack={content.primaryStack} />
      <ExperienceEducation experiences={content.experiences} education={content.education} />
      <section id="projects" className="py-20 sm:py-28 px-6 scroll-mt-24">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-14">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] light:text-primary-ink font-medium mb-2">Selected work</p>
              <h2 className="font-display text-4xl sm:text-5xl font-bold light:text-foreground">Projects</h2>
            </div>
            <p className="text-sm light:text-muted-foreground max-w-xs sm:text-right">
              A few things I&apos;ve built that I&apos;m actually proud of.
            </p>
          </div>

          <ProjectList projects={featuredProjects} />

          <div className="mt-12 flex justify-center">
            <TransitionLink
              href="/projects"
              className="group flex items-center gap-2 text-sm font-medium light:text-muted-foreground light:hover:text-foreground transition-colors duration-200 border light:border-border light:hover:border-primary px-6 py-3 rounded-sm"
            >
              View all projects
              <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </TransitionLink>
          </div>
        </div>
      </section>
      <section id="stack" className="py-20 scroll-mt-24">
        <div className="max-w-6xl mx-auto px-6 mb-10">
          <p className="text-xs uppercase tracking-[0.2em] light:text-primary-ink font-medium mb-2">Tools of the trade</p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold light:text-foreground">Tech Stack</h2>
        </div>
        <TechRadar technologies={content.radar} categories={content.categories} />
      </section>
      <ContactSection />
    </div>
  )
}
