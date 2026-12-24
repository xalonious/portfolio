"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { requireAdmin } from "@/lib/cms/auth"
import { collectionName } from "@/lib/cms/content-schema"
import { restoreContentRevision, saveContent } from "@/lib/cms/content-repository"
import { persistPreparedImage, prepareTechnologyIcon } from "@/lib/cms/media"
import { TECHNOLOGY_ICON_FORMATS } from "@/lib/cms/technology-icons"

const change = z.object({ name: collectionName, version: z.number().int().nonnegative() })
const save = change.extend({ document: z.unknown(), publish: z.boolean() })
const restore = change.extend({ revisionId: z.uuid() })

function failure(error: unknown) {
  if (error instanceof z.ZodError) {
    return {
      ok: false as const,
      errors: error.issues.map(issue => {
        const path = issue.path.map(segment => typeof segment === "number"
          ? String(segment + 1)
          : String(segment).replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()).join(" › ")
        return path ? `${path} — ${issue.message}` : issue.message
      }),
    }
  }
  return { ok: false as const, errors: [error instanceof Error ? error.message : "The change could not be saved."] }
}

export async function saveContentAction(input: unknown) {
  await requireAdmin()
  try {
    const { name, version, document, publish } = save.parse(input)
    const editor = saveContent(name, document, version, publish)
    if (publish) revalidatePath("/")
    revalidatePath(`/admin/${name}`)
    return { ok: true as const, editor }
  } catch (error) {
    return failure(error)
  }
}

export async function restoreContentAction(input: unknown) {
  await requireAdmin()
  try {
    const { name, version, revisionId } = restore.parse(input)
    const editor = restoreContentRevision(name, revisionId, version)
    revalidatePath(`/admin/${name}`)
    return { ok: true as const, editor }
  } catch (error) {
    return failure(error)
  }
}

export async function uploadTechnologyIcon(form: FormData) {
  await requireAdmin()
  try {
    const file = form instanceof FormData ? form.get("file") : null
    if (!(file instanceof File)) {
      throw new Error(`Choose a ${TECHNOLOGY_ICON_FORMATS} image up to 512 KB.`)
    }
    const prepared = await prepareTechnologyIcon(file)
    persistPreparedImage(prepared)
    return {
      ok: true as const,
      asset: { publicPath: prepared.asset.publicPath, originalName: prepared.asset.originalName },
    }
  } catch (error) {
    return failure(error)
  }
}
