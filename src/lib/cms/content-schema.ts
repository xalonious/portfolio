import { z } from "zod"

export const collectionName = z.enum(["experience", "education", "technologies"])
export type CollectionName = z.infer<typeof collectionName>

const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/, "Use a stable lowercase ID.")
const order = z.number().int().min(0).max(100_000)
const label = z.string().trim().min(1, "Enter a value.").max(160)
const description = z.string().trim().min(1, "Enter a description.").max(3000)
export const categoryColor = z.string().regex(/^#[0-9a-f]{6}$/i, "Use a six-digit hex colour, e.g. #C47A8A.")
const month = z.string().regex(/^(?!0000)[0-9]{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM.")
const yearOrMonth = z.string().regex(/^(?!0000)[0-9]{4}(-(0[1-9]|1[0-2]))?$/, "Use YYYY or YYYY-MM.")

function orderedUnique<T extends { id: string }>(item: z.ZodType<T>, max: number) {
  return z.array(item).max(max).superRefine((items, ctx) => {
    const ids = new Set<string>()
    items.forEach((entry, index) => {
      if (ids.has(entry.id)) ctx.addIssue({ code: "custom", path: [index, "id"], message: "Duplicate ID." })
      ids.add(entry.id)
    })
  })
}

function datesAreChronological({ startDate, endDate }: { startDate: string; endDate?: string | null }) {
  const firstMonth = startDate.length === 4 ? startDate + "-01" : startDate
  const lastMonth = endDate?.length === 4 ? endDate + "-12" : endDate
  return !lastMonth || firstMonth <= lastMonth
}

const ordered = { id, sortOrder: order }
const experience = z.strictObject({
  ...ordered, title: label, company: label, employmentType: label.nullish(),
  startDate: month, endDate: month.nullish(), description,
  statistics: orderedUnique(z.strictObject({ id, value: label, label }), 30).default([]),
  achievements: orderedUnique(z.strictObject({ id, title: label, description }), 30).default([]),
  technologyIds: z.array(id).max(200).default([]).refine(
    refs => new Set(refs).size === refs.length, "Select each technology only once.",
  ),
}).refine(datesAreChronological, { path: ["endDate"], message: "End date must be on or after the start date." })

const education = z.strictObject({
  ...ordered, degree: label, institution: label, specialisation: label.nullish(),
  startDate: yearOrMonth, endDate: yearOrMonth.nullish(), description,
}).refine(datesAreChronological, { path: ["endDate"], message: "End date must be on or after the start date." })

const category = z.strictObject({ ...ordered, name: label, color: categoryColor })
export const proficiency = z.enum(["Proficient", "Familiar"])
const technology = z.strictObject({
  ...ordered, name: label, shortName: label.nullish(), icon: z.string().max(512).nullish(),
  categoryId: id, level: proficiency, isPrimary: z.boolean(), showInRadar: z.boolean(),
  primarySortOrder: order,
})

export const contentSchemas = {
  experience: z.strictObject({ entries: orderedUnique(experience, 200) }),
  education: z.strictObject({ entries: orderedUnique(education, 200) }),
  technologies: z.strictObject({
    categories: orderedUnique(category, 100),
    technologies: orderedUnique(technology, 500),
  }).superRefine((document, ctx) => {
    const ids = new Set(document.categories.map(item => item.id))
    document.technologies.forEach((item, index) => {
      if (!ids.has(item.categoryId)) ctx.addIssue({
        code: "custom", path: ["technologies", index, "categoryId"],
        message: `Assign a category to ${item.name || "this technology"} before saving.`,
      })
    })
  }),
}

export type ContentDocuments = { [K in CollectionName]: z.infer<(typeof contentSchemas)[K]> }
export type Experience = z.infer<typeof experience>
export type Education = z.infer<typeof education>
export type Technology = z.infer<typeof technology>
export type TechnologyCategory = z.infer<typeof category>

export function parseContent<K extends CollectionName>(name: K, input: unknown): ContentDocuments[K] {
  return contentSchemas[name].parse(input) as ContentDocuments[K]
}

export function assertExperienceTechnologyReferences(
  document: ContentDocuments["experience"],
  available: Iterable<string>,
  scope: "available" | "published",
) {
  const ids = new Set(available)
  for (const entry of document.entries) {
    const missing = entry.technologyIds.filter(ref => !ids.has(ref))
    if (missing.length) {
      throw new Error(`${entry.title} at ${entry.company} references technologies that are no longer ${scope} (${missing.join(", ")}). Remove those references or make the technologies available first.`)
    }
  }
}

export function byDisplayOrder<T extends { sortOrder: number; id: string }>(a: T, b: T) {
  return a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
}
