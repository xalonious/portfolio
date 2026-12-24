import { notFound } from "next/navigation"
import { ExperienceEditor, EducationEditor } from "@/components/admin/content/JourneyEditors"
import { TechnologyEditor } from "@/components/admin/content/TechnologyEditor"
import { requireAdmin } from "@/lib/cms/auth"
import { collectionName } from "@/lib/cms/content-schema"
import { getContentEditor, getTechnologyChoices, listBundledTechnologyIcons } from "@/lib/cms/content-repository"
import { listTechnologyIconMedia } from "@/lib/cms/media"

export const dynamic = "force-dynamic"

export default async function ContentAdminPage({ params }: { params: Promise<{ collection: string }> }) {
  await requireAdmin()
  const name = collectionName.safeParse((await params).collection)
  if (!name.success) notFound()

  switch (name.data) {
    case "experience":
      return <ExperienceEditor initial={getContentEditor("experience")} choices={getTechnologyChoices()} />
    case "education":
      return <EducationEditor initial={getContentEditor("education")} />
    case "technologies":
      return <TechnologyEditor initial={getContentEditor("technologies")}
        icons={listBundledTechnologyIcons()} initialMedia={listTechnologyIconMedia()} />
  }
}
