"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const sections = [
  { href: "/admin", label: "Projects" },
  { href: "/admin/experience", label: "Experience" },
  { href: "/admin/education", label: "Education" },
  { href: "/admin/technologies", label: "Tech Stack" },
]

export function ContentNavigation() {
  const pathname = usePathname()
  return (
    <nav aria-label="Portfolio CMS" className="mx-auto max-w-6xl px-6 pt-24">
      <ul className="flex flex-wrap gap-x-6 border-b border-border">
        {sections.map(({ href, label }) => {
          const active = pathname === href || (href === "/admin" && pathname.startsWith("/admin/projects/"))
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className={`block border-b-2 px-1 py-3 text-sm font-medium hover:text-foreground ${active ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}>
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
