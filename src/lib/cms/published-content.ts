import { getDatabase, runTransaction } from "./database"
import type { Education, Experience, Technology, TechnologyCategory } from "./content-schema"

export type PublicExperience = Omit<Experience, "technologyIds"> & {
  technologies: Pick<Technology, "id" | "name">[]
}
export type PublishedPortfolio = {
  experiences: PublicExperience[]
  education: Education[]
  categories: TechnologyCategory[]
  radar: Technology[]
  primaryStack: Technology[]
}

type TechnologyRow = {
  id: string; name: string; short_name: string | null; icon: string | null
  category_id: string; level: Technology["level"]; is_primary: number
  show_in_radar: number; sort_order: number; primary_sort_order: number
}
type ExperienceRow = {
  id: string; title: string; company: string; employment_type: string | null; start_date: string
  end_date: string | null; description: string; statistics_json: string
  achievements_json: string; sort_order: number
}
type EducationRow = {
  id: string; degree: string; institution: string; specialisation: string | null
  start_date: string; end_date: string | null; description: string; sort_order: number
}
type CategoryRow = { id: string; name: string; color: string; sort_order: number }
type ExperienceTechnologyRow = { experience_id: string; id: string; name: string }

function toTechnology(row: TechnologyRow): Technology {
  return {
    id: row.id, name: row.name, shortName: row.short_name, icon: row.icon,
    categoryId: row.category_id, level: row.level, isPrimary: row.is_primary === 1,
    showInRadar: row.show_in_radar === 1, sortOrder: row.sort_order, primarySortOrder: row.primary_sort_order,
  }
}

export function getPublishedPortfolio(): PublishedPortfolio {
  return runTransaction(() => {
    const database = getDatabase()
    const references = database.prepare(`
      SELECT x.experience_id, t.id, t.name
      FROM published_experience_technologies x JOIN published_technologies t ON t.id = x.technology_id
      ORDER BY x.experience_id, x.sort_order, t.id
    `).all() as unknown as ExperienceTechnologyRow[]
    const technologiesByExperience = new Map<string, PublicExperience["technologies"]>()
    for (const ref of references) {
      const items = technologiesByExperience.get(ref.experience_id) ?? []
      items.push({ id: ref.id, name: ref.name })
      technologiesByExperience.set(ref.experience_id, items)
    }
    const experiences = database.prepare("SELECT * FROM published_experiences ORDER BY sort_order, id")
      .all() as unknown as ExperienceRow[]
    const education = database.prepare("SELECT * FROM published_education ORDER BY sort_order, id")
      .all() as unknown as EducationRow[]
    const categories = database.prepare("SELECT * FROM published_technology_categories ORDER BY sort_order, id")
      .all() as unknown as CategoryRow[]
    const radar = database.prepare("SELECT * FROM published_technologies WHERE show_in_radar = 1 ORDER BY sort_order, id")
      .all() as unknown as TechnologyRow[]
    const primaryStack = database.prepare("SELECT * FROM published_primary_stack ORDER BY primary_sort_order, id")
      .all() as unknown as TechnologyRow[]

    return {
      experiences: experiences.map(row => ({
        id: row.id, title: row.title, company: row.company, employmentType: row.employment_type,
        startDate: row.start_date, endDate: row.end_date, description: row.description,
        statistics: JSON.parse(row.statistics_json), achievements: JSON.parse(row.achievements_json),
        technologies: technologiesByExperience.get(row.id) ?? [], sortOrder: row.sort_order,
      })),
      education: education.map(row => ({
        id: row.id, degree: row.degree, institution: row.institution, specialisation: row.specialisation,
        startDate: row.start_date, endDate: row.end_date, description: row.description, sortOrder: row.sort_order,
      })),
      categories: categories.map(row => ({ id: row.id, name: row.name, color: row.color, sortOrder: row.sort_order })),
      radar: radar.map(toTechnology),
      primaryStack: primaryStack.map(toTechnology),
    }
  }, "DEFERRED")
}
