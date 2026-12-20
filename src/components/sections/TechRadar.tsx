"use client"

import { useState, useRef, useMemo, useSyncExternalStore, type MouseEvent, type RefObject } from "react"
import { motion, motionValue, useAnimationFrame, useSpring, type MotionValue } from "framer-motion"
import { TechnologyIcon } from "@/components/ui/TechnologyIcon"
import type { Technology, TechnologyCategory } from "@/lib/cms/content-schema"

const LEVEL_SIZE = { Proficient: 76, Familiar: 54 }
const W = 1100
const BAND_HEIGHT = 420
const BAND_CAPACITY = 30
const MOTION_QUERY = "(min-width: 40rem) and (prefers-reduced-motion: no-preference)"

function subscribeToMotion(callback: () => void) {
  const query = window.matchMedia(MOTION_QUERY)
  query.addEventListener("change", callback)
  return () => query.removeEventListener("change", callback)
}

function categoryStyle({ id, color }: TechnologyCategory) {
  return {
    backgroundColor: `var(--radar-${id}, color-mix(in srgb, ${color} 12%, transparent))`,
    borderColor: `var(--radar-${id}-border, color-mix(in srgb, ${color} 30%, transparent))`,
  }
}

function sr(seed: number) {
  const x = Math.sin(seed + 1) * 10000
  return x - Math.floor(x)
}

interface Bubble {
  x: number; y: number; r: number
  floatX: number; floatY: number
  duration: number; delay: number
}

function layOutBand(techs: Technology[]): Bubble[] {
  const pad = 12
  const margin = 14
  const cols = Math.ceil(Math.sqrt(techs.length * (W / BAND_HEIGHT)))
  const rows = Math.ceil(techs.length / cols)
  const cellW = W / cols
  const cellH = BAND_HEIGHT / rows

  const bubbles = techs.map((tech, i) => {
    const r = LEVEL_SIZE[tech.level] / 2
    const col = i % cols
    const row = Math.floor(i / cols)
    const cx = cellW * col + cellW * 0.15 + sr(i * 7) * cellW * 0.7
    const cy = cellH * row + cellH * 0.15 + sr(i * 13) * cellH * 0.7
    return {
      x: Math.max(margin + r, Math.min(W - margin - r, cx)),
      y: Math.max(margin + r, Math.min(BAND_HEIGHT - margin - r, cy)),
      r,
      floatX: (sr(i * 3) - 0.5) * 7,
      floatY: (sr(i * 5) - 0.5) * 7,
      duration: 4 + sr(i * 11) * 3,
      delay: sr(i * 17) * 3,
    }
  })
  if (bubbles.length === 1) return [{ ...bubbles[0], x: W / 2, y: BAND_HEIGHT / 2 }]

  for (let pass = 0; pass < 200; pass++) {
    let moved = false
    for (let a = 0; a < bubbles.length; a++) {
      const first = bubbles[a]
      for (let b = a + 1; b < bubbles.length; b++) {
        const second = bubbles[b]
        const dx = second.x - first.x
        const dy = second.y - first.y
        const distance = Math.hypot(dx, dy)
        const minimum = first.r + second.r + pad
        if (minimum - distance > 0.01) {
          const overlap = (minimum - distance) / 2
          const nx = distance ? dx / distance : 1
          const ny = distance ? dy / distance : 0
          first.x -= nx * overlap
          first.y -= ny * overlap
          second.x += nx * overlap
          second.y += ny * overlap
          moved = true
        }
      }
      first.x = Math.max(margin + first.r, Math.min(W - margin - first.r, first.x))
      first.y = Math.max(margin + first.r, Math.min(BAND_HEIGHT - margin - first.r, first.y))
    }
    if (!moved) break
  }
  return bubbles
}

function generateBubbles(techs: Technology[]) {
  // Bound collision work per band while reserving space for larger registries.
  const layout = new Map<string, Bubble>()
  for (let start = 0; start < techs.length; start += BAND_CAPACITY) {
    const band = techs.slice(start, start + BAND_CAPACITY)
    const offset = (start / BAND_CAPACITY) * BAND_HEIGHT
    layOutBand(band).forEach((bubble, index) => {
      // Round subpixel differences from Math.sin and Math.hypot before rendering SVG on both runtimes.
      layout.set(band[index].id, {
        ...bubble,
        x: Math.round(bubble.x * 100) / 100,
        y: Math.round((bubble.y + offset) * 100) / 100,
      })
    })
  }
  return layout
}

type Point = { x: number; y: number }
type RadarItem = Technology & { category: TechnologyCategory }

function BubbleNode({ tech, bubble, filtered, animate, offset, onEnter, onLeave }: {
  tech: RadarItem; bubble: Bubble; filtered: boolean; animate: boolean; offset: { x: MotionValue<number>; y: MotionValue<number> }
  onEnter: () => void; onLeave: () => void
}) {
  const sx = useSpring(offset.x, { stiffness: 80, damping: 14, mass: 0.6 })
  const sy = useSpring(offset.y, { stiffness: 80, damping: 14, mass: 0.6 })
  const id = tech.id
  const iconSize = Math.round(bubble.r * 0.42)
  const colors = categoryStyle(tech.category)
  const maxChars = bubble.r >= 35 ? 14 : 11
  const chars = Array.from(tech.name)
  const label = chars.length > maxChars ? chars.slice(0, maxChars - 1).join("") + "…" : tech.name

  return (
    <motion.g
      aria-label={`${tech.name}, ${tech.category.name}, ${tech.level}`}
      tabIndex={filtered ? -1 : 0}
      opacity={filtered ? 0.15 : 1}
      style={animate ? { x: sx, y: sy } : undefined}
      onMouseEnter={onEnter} onMouseLeave={onLeave} onFocus={onEnter} onBlur={onLeave}
      whileHover={filtered || !animate ? undefined : { scale: 1.08 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <circle cx={bubble.x} cy={bubble.y} r={bubble.r}
        style={{ fill: filtered ? "var(--muted)" : colors.backgroundColor, stroke: filtered ? "var(--border)" : colors.borderColor }}
        strokeWidth="1" />
      <foreignObject x={bubble.x - iconSize / 2} y={bubble.y - bubble.r * 0.52} width={iconSize} height={iconSize}>
        <TechnologyIcon key={id} icon={tech.icon} size={iconSize} />
      </foreignObject>
      <text x={bubble.x} y={bubble.y + bubble.r * 0.38} textAnchor="middle"
        fontSize={bubble.r >= 35 ? "10" : "8.5"} fontFamily="var(--font-dm-sans), sans-serif"
        fill="var(--muted-foreground)" opacity={filtered ? 0.3 : 0.85}>
        {label}
      </text>
    </motion.g>
  )
}

// Use one active animation clock for the entire desktop chart.
function BubbleMotion({ bubbles, focusCategory, mousePos, positions }: {
  bubbles: Map<string, Bubble>; focusCategory: string | null; mousePos: RefObject<Point | null>
  positions: Map<string, { x: MotionValue<number>; y: MotionValue<number>; categoryId: string }>
}) {
  useAnimationFrame(time => {
    const t = time / 1000
    for (const [id, bubble] of bubbles) {
      const position = positions.get(id)
      if (!position) continue
      const idleX = Math.sin(t / bubble.duration * Math.PI * 2 + bubble.delay) * bubble.floatX
      const idleY = Math.cos(t / (bubble.duration * 1.1) * Math.PI * 2 + bubble.delay + 0.3) * bubble.floatY
      let repelX = 0
      let repelY = 0
      if (mousePos.current && (!focusCategory || focusCategory === position.categoryId)) {
        const dx = bubble.x - mousePos.current.x
        const dy = bubble.y - mousePos.current.y
        const distance = Math.hypot(dx, dy)
        if (distance > bubble.r && distance < 100) {
          const force = (1 - distance / 100) * 42
          repelX = dx / distance * force
          repelY = dy / distance * force
        }
      }
      position.x.set(idleX + repelX)
      position.y.set(idleY + repelY)
    }
  })
  return null
}

export function TechRadar({ technologies, categories }: { technologies: Technology[]; categories: TechnologyCategory[] }) {
  const [tooltipId, setTooltip] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const mousePos = useRef<Point | null>(null)
  const animate = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(MOTION_QUERY).matches, () => false)
  const items = useMemo(() => {
    const byId = new Map(categories.map(category => [category.id, category]))
    return technologies.flatMap(tech => {
      const category = byId.get(tech.categoryId)
      return category && tech.showInRadar ? [{ ...tech, category }] : []
    })
  }, [categories, technologies])
  const bubbles = useMemo(() => generateBubbles(items), [items])
  const positions = useMemo(() => new Map(items.map(item => [item.id, {
    x: motionValue(0), y: motionValue(0), categoryId: item.categoryId,
  }])), [items])

  const categoryIds = new Set(items.map(item => item.categoryId))
  const visibleCategories = categories.filter(category => categoryIds.has(category.id))
  const activeCategory = selectedCategory && categoryIds.has(selectedCategory) ? selectedCategory : null
  const height = BAND_HEIGHT * Math.ceil(items.length / BAND_CAPACITY)
  const tooltipTech = items.find(tech => tech.id === tooltipId && (!activeCategory || tech.categoryId === activeCategory))
  const tooltipBubble = tooltipTech && bubbles.get(tooltipTech.id)

  function onMouseMove(event: MouseEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    mousePos.current = {
      x: (event.clientX - rect.left) * W / rect.width,
      y: (event.clientY - rect.top) * height / rect.height,
    }
  }

  if (!items.length) return <p className="mx-auto max-w-6xl px-6 text-sm text-muted-foreground">No technologies are currently shown in the radar.</p>

  return (
    <div className="w-full">
      <div className="mx-auto max-w-6xl space-y-6 px-6 sm:hidden">
        {visibleCategories.map(category => (
          <div key={category.id}>
            <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{category.name}</p>
            <ul className="flex flex-wrap gap-2">
              {items.filter(tech => tech.categoryId === category.id).map(tech => (
                <li key={tech.id} className="flex min-w-0 items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-xs font-medium"
                  style={categoryStyle(category)}>
                  <TechnologyIcon icon={tech.icon} size={14} />
                  <span className="min-w-0 break-words">{tech.name}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="hidden sm:block">
        <div aria-label="Filter TechRadar by category" role="group" className="mx-auto mb-8 flex max-w-6xl flex-wrap gap-2 px-6">
          {visibleCategories.map(category => (
            <button type="button" key={category.id} aria-pressed={activeCategory === category.id}
              onClick={() => setSelectedCategory(activeCategory === category.id ? null : category.id)}
              className="max-w-full break-words rounded-sm border border-border px-3 py-1 text-xs font-medium text-foreground/75 transition-colors"
              style={activeCategory === category.id ? categoryStyle(category) : undefined}>
              {category.name}
            </button>
          ))}
          {activeCategory && (
            <button type="button" onClick={() => setSelectedCategory(null)}
              className="rounded-sm border border-border px-3 py-1 text-xs font-medium text-foreground/75 hover:text-foreground">
              Clear
            </button>
          )}
        </div>
        <div className="relative w-full">
          {animate && <BubbleMotion bubbles={bubbles} positions={positions} focusCategory={activeCategory} mousePos={mousePos} />}
          <svg aria-label="TechRadar bubbles" viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full"
            onMouseMove={onMouseMove} onMouseLeave={() => { mousePos.current = null; setTooltip(null) }}>
            {items.map(tech => (
              <BubbleNode key={tech.id} tech={tech} bubble={bubbles.get(tech.id)!}
                offset={positions.get(tech.id)!} animate={animate}
                filtered={activeCategory !== null && activeCategory !== tech.categoryId}
                onEnter={() => setTooltip(tech.id)} onLeave={() => setTooltip(null)} />
            ))}
          </svg>
          {tooltipTech && tooltipBubble && (
            <div className="pointer-events-none absolute z-30 w-max max-w-56 -translate-x-1/2 -translate-y-full break-words rounded-sm border border-border bg-card px-2.5 py-1.5 text-xs shadow-lg"
              style={{
                left: `clamp(7rem, ${(tooltipBubble.x / W) * 100}%, calc(100% - 7rem))`,
                top: `${Math.max((tooltipBubble.y - tooltipBubble.r - 8) / height * 100, 0)}%`,
              }}>
              <span className="font-semibold">{tooltipTech.name}</span>
              <span className="text-foreground/75"> · {tooltipTech.category.name} · {tooltipTech.level}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
