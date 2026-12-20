import { randomUUID } from "node:crypto"
import { readFileSync } from "node:fs"
import path from "node:path"
import type { DatabaseSync } from "node:sqlite"
import { assertExperienceTechnologyReferences, parseContent } from "./content-schema"

// IDs are persistent even when CMS editors rename entries.
const categories = [
  { id: "frontend", name: "Frontend", color: "#C47A8A", sortOrder: 0 },
  { id: "backend", name: "Backend", color: "#63B3ED", sortOrder: 1 },
  { id: "infrastructure", name: "Infrastructure", color: "#9ACD64", sortOrder: 2 },
  { id: "tools", name: "Tools", color: "#B4B4B4", sortOrder: 3 },
]
const radar = [
  ["react", "React", "frontend", "Proficient"],
  ["nextjs", "Next.js", "frontend", "Proficient"],
  ["typescript", "TypeScript", "frontend", "Proficient"],
  ["tailwindcss", "TailwindCSS", "frontend", "Proficient"],
  ["javascript", "JavaScript", "frontend", "Proficient"],
  ["css", "CSS", "frontend", "Proficient"],
  ["html", "HTML", "frontend", "Proficient"],
  ["electron", "Electron", "frontend", "Familiar"],
  ["nodejs", "Node.js", "backend", "Proficient"],
  ["express", "Express", "backend", "Proficient"],
  ["java", "Java", "backend", "Proficient"],
  ["csharp", "C#", "backend", "Familiar"],
  ["dotnet", ".NET", "backend", "Familiar"],
  ["python", "Python", "backend", "Familiar"],
  ["go", "Go", "backend", "Familiar"],
  ["prisma", "Prisma", "backend", "Proficient"],
  ["mysql", "MySQL", "backend", "Proficient"],
  ["mongodb", "MongoDB", "backend", "Proficient"],
  ["docker", "Docker", "infrastructure", "Proficient"],
  ["nginx", "Nginx", "infrastructure", "Proficient"],
  ["linux", "Linux", "infrastructure", "Proficient"],
  ["bash", "Bash", "infrastructure", "Familiar"],
  ["git", "Git", "tools", "Proficient"],
  ["github", "GitHub", "tools", "Proficient"],
]
const primary = ["typescript", "react", "nodejs", "express", "tailwindcss", "prisma", "mysql"]

const technologies = parseContent("technologies", {
  categories,
  technologies: [
    ...radar.map(([id, name, categoryId, level], sortOrder) => ({
      id, name, categoryId, level, sortOrder, icon: `/tech/${id}.svg`,
      shortName: id === "tailwindcss" ? "Tailwind" : null,
      showInRadar: true, isPrimary: primary.includes(id),
      primarySortOrder: Math.max(0, primary.indexOf(id)),
    })),
    ...[["sql-server", "SQL Server", "backend"], ["vba", "VBA", "tools"], ["ci-cd", "CI/CD", "infrastructure"]]
      .map(([id, name, categoryId], index) => ({
        id, name, categoryId, level: "Familiar", sortOrder: radar.length + index,
        isPrimary: false, showInRadar: false, primarySortOrder: 0,
      })),
  ],
})

const experience = parseContent("experience", { entries: [{
  id: "rentweb-internship", title: "Full-Stack Software Engineering Intern", company: "Rentweb",
  employmentType: "Internship", startDate: "2026-10", endDate: "2026-12", sortOrder: 0,
  description: "Worked across ten commercial and internal software projects with substantial autonomy over software architecture, implementation and technical decision-making.",
  statistics: [
    { id: "projects", value: "10", label: "Projects" },
    { id: "working-days", value: "50", label: "Working days" },
    { id: "lines", value: "100k+", label: "Lines contributed" },
    { id: "performance", value: "5×+", label: "Performance improvement" },
  ],
  achievements: [
    {
      id: "federation", title: "Federation management",
      description: "Developed a comprehensive management platform for a Belgian golf billiards federation, covering membership administration, clubs, seasons and competition rules.",
    },
    {
      id: "automation", title: "Event-driven automation",
      description: "Built a configurable automation platform with persistent queues and external integrations.",
    },
    {
      id: "optimisation", title: "Performance optimisation",
      description: "Reduced a 15-minute single-table import to a sub-three-minute full synchronisation.",
    },
    {
      id: "production", title: "Production applications",
      description: "Delivered inventory management functionality actively used by a business.",
    },
  ],
  technologyIds: ["typescript", "react", "nextjs", "nodejs", "express", "prisma", "mysql", "sql-server", "vba", "ci-cd"],
}] })

const education = parseContent("education", { entries: [{
  id: "hogent-applied-computer-science", degree: "Bachelor of Applied Computer Science", institution: "HOGENT",
  specialisation: "Full-Stack Development", startDate: "2023", endDate: null, sortOrder: 0,
  description: "Studying Applied Computer Science with a specialisation in Full-Stack Development, combining practical software engineering with foundations in networking, cybersecurity and IT infrastructure.",
}] })

export function migratePortfolioContent(database: DatabaseSync) {
  const schema = readFileSync(path.join(process.cwd(), "database", "portfolio-content.sql"), "utf8")
  database.exec("BEGIN IMMEDIATE")
  try {
    database.exec(schema)
    const insert = database.prepare(
      "INSERT INTO portfolio_content (collection, published_json, updated_at, published_at) VALUES (?, ?, ?, ?) ON CONFLICT(collection) DO NOTHING",
    )
    const revise = database.prepare(
      "INSERT INTO portfolio_content_revisions (id, collection, document_json, created_at) VALUES (?, ?, ?, ?)",
    )
    const now = new Date().toISOString()
    assertExperienceTechnologyReferences(experience, technologies.technologies.map(item => item.id), "published")
    for (const [name, document] of Object.entries({ technologies, experience, education })) {
      const json = JSON.stringify(document)
      if (insert.run(name, json, now, now).changes) revise.run(randomUUID(), name, json, now)
    }
    database.exec("COMMIT")
  } catch (error) {
    database.exec("ROLLBACK")
    throw error
  }
}
