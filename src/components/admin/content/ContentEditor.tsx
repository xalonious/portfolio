"use client"

import { useState, useTransition, type ReactNode } from "react"
import { saveContentAction, restoreContentAction } from "@/app/admin/content-actions"
import type { CollectionName, ContentDocuments } from "@/lib/cms/content-schema"

export type EditorData<T> = {
  document: T
  version: number
  hasDraft: boolean
  publishedAt: string
  revisions: { id: string; createdAt: string }[]
}

export const fieldStyle = "mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary"
export const buttonStyle = "rounded-sm border border-border px-3 py-2 text-sm font-medium hover:border-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })

export function ContentEditor<K extends CollectionName>({
  name, title, initial, children,
}: {
  name: K
  title: string
  initial: EditorData<ContentDocuments[K]>
  children: (value: ContentDocuments[K], change: (value: ContentDocuments[K]) => void) => ReactNode
}) {
  const [editor, setEditor] = useState(initial)
  const [document, setDocument] = useState(initial.document)
  const [notice, setNotice] = useState("")
  const [errors, setErrors] = useState<string[]>([])
  const [pending, startTransition] = useTransition()
  const changed = document !== editor.document

  function submit(publish: boolean, revisionId?: string) {
    setNotice("")
    setErrors([])
    startTransition(async () => {
      try {
        const input = { name, version: editor.version }
        const result = revisionId
          ? await restoreContentAction({ ...input, revisionId })
          : await saveContentAction({ ...input, document, publish })
        if (!result.ok) {
          setErrors(result.errors)
          return
        }
        const next = result.editor as EditorData<ContentDocuments[K]>
        setEditor(next)
        setDocument(next.document)
        setNotice(revisionId ? "Revision restored to draft." : publish ? "Published." : "Draft saved.")
      } catch {
        setErrors(["The request could not be completed. Reload the page if your connection was interrupted."])
      }
    })
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 pb-24 pt-8">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-7">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary-ink">Portfolio CMS</p>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-5xl">{title}</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {changed ? "Unsaved changes" : editor.hasDraft ? "Draft saved" : "Published"}
            {" · "}Last published {dateTime.format(new Date(editor.publishedAt))} UTC
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonStyle} disabled={pending || !changed}
            onClick={() => submit(false)}>Save draft</button>
          <button type="button" className={`${buttonStyle} border-primary bg-primary text-primary-foreground`}
            disabled={pending || (!changed && !editor.hasDraft)}
            onClick={() => {
              if (window.confirm(`Publish ${title.toLowerCase()} to the portfolio?`)) submit(true)
            }}>Publish</button>
        </div>
      </header>
      <div role="status" className="text-sm text-foreground">
        {(pending || notice) && <p className="mt-4">{pending ? "Saving…" : notice}</p>}
      </div>
      {errors.length > 0 && (
        <div role="alert" className="mt-4 rounded-sm border border-destructive bg-card p-4 text-sm">
          <p className="font-semibold text-destructive">Check the collection before saving</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errors.map((error, index) => <li key={index}>{error}</li>)}
          </ul>
        </div>
      )}
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <fieldset disabled={pending} className="min-w-0 space-y-7">
          <legend className="sr-only">{title} fields</legend>
          {children(document, setDocument)}
        </fieldset>
        <aside aria-label="Revision history" className="h-fit rounded-sm border border-border bg-card p-4">
          <h2 className="font-semibold">Revision history</h2>
          <p className="mt-2 text-xs text-muted-foreground">Restore a published version into the draft.</p>
          <ul className="mt-3 max-h-96 divide-y divide-border overflow-auto">
            {editor.revisions.map(revision => (
              <li key={revision.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <time dateTime={revision.createdAt}>{dateTime.format(new Date(revision.createdAt))} UTC</time>
                <button type="button" className={buttonStyle} disabled={pending}
                  aria-label={`Restore revision from ${dateTime.format(new Date(revision.createdAt))} UTC`}
                  onClick={() => {
                    if (window.confirm("Replace your current draft and unsaved edits with this revision?")) {
                      submit(false, revision.id)
                    }
                  }}>Restore</button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  )
}
