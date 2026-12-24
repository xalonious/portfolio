"use client"

import { useState } from "react"
import { uploadTechnologyIcon } from "@/app/admin/content-actions"
import {
  byDisplayOrder, proficiency, type ContentDocuments, type Technology,
} from "@/lib/cms/content-schema"
import { TECHNOLOGY_ICON_FORMATS, TECHNOLOGY_ICON_MAX_BYTES, TECHNOLOGY_ICON_MIME_TYPES } from "@/lib/cms/technology-icons"
import { TechnologyIcon } from "@/components/ui/TechnologyIcon"
import { buttonStyle, ContentEditor, fieldStyle, type EditorData } from "./ContentEditor"
import { displayOrder, EditList, moveItem, OrderButtons, TextField } from "./CollectionFields"

type Registry = ContentDocuments["technologies"]
type IconAsset = { publicPath: string; originalName: string }

function IconLibrary({ onUpload }: { onUpload: (asset: IconAsset) => void }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  return (
    <div className="space-y-2 border-b border-border pb-4">
      <label className="block text-sm font-medium">
        Upload icon
        <input type="file" accept={[...TECHNOLOGY_ICON_MIME_TYPES, ".svg"].join(",")} className={fieldStyle}
          disabled={uploading} onChange={async event => {
            const file = event.target.files?.[0]
            event.target.value = ""
            if (!file) return
            setError("")
            setNotice("")
            if (!file.size || file.size > TECHNOLOGY_ICON_MAX_BYTES) {
              setError(`Choose a ${TECHNOLOGY_ICON_FORMATS} image up to 512 KB.`)
              return
            }
            setUploading(true)
            try {
              const form = new FormData()
              form.set("file", file)
              const result = await uploadTechnologyIcon(form)
              if (result.ok) {
                onUpload(result.asset)
                setNotice(`${result.asset.originalName} is ready to select in a technology's icon field.`)
              } else setError(result.errors.join(" "))
            } catch {
              setError("Upload failed. Try again.")
            } finally {
              setUploading(false)
            }
          }} />
      </label>
      <p className="text-xs text-muted-foreground">{TECHNOLOGY_ICON_FORMATS}, up to 512 KB.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <p role="status" className="text-sm">{uploading ? "Uploading…" : notice}</p>
    </div>
  )
}

function TechnologyFields({ item, edit, categories, icons, media }: {
  item: Technology; edit: (patch: Partial<Technology>) => void
  categories: Registry["categories"]; icons: string[]; media: IconAsset[]
}) {
  const knownIcon = icons.includes(item.icon ?? "") || media.some(asset => asset.publicPath === item.icon)
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Name" value={item.name} change={name => edit({ name })} />
        <TextField label="Short name (optional)" value={item.shortName ?? ""}
          change={shortName => edit({ shortName: shortName || null })} />
        <label className="text-sm font-medium">Category
          <select className={fieldStyle} value={item.categoryId} onChange={event => edit({ categoryId: event.target.value })}>
            <option value="" disabled>Choose a category</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name || "New category"}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Proficiency
          <select className={fieldStyle} value={item.level} onChange={event => edit({ level: proficiency.parse(event.target.value) })}>
            {proficiency.options.map(level => <option key={level}>{level}</option>)}
          </select>
        </label>
      </div>
      <div className="flex items-end gap-3">
        <label className="min-w-0 flex-1 text-sm font-medium">Icon
          <select className={fieldStyle} value={item.icon ?? ""} onChange={event => edit({ icon: event.target.value || null })}>
            <option value="">Fallback icon</option>
            {item.icon && !knownIcon && <option value={item.icon}>Unavailable icon</option>}
            <optgroup label="Bundled SVG icons">
              {icons.map(icon => <option key={icon} value={icon}>{icon.split("/").pop()}</option>)}
            </optgroup>
            {media.length > 0 && <optgroup label="Media library">
              {media.map(asset => <option key={asset.publicPath} value={asset.publicPath}>{asset.originalName}</option>)}
            </optgroup>}
          </select>
        </label>
        <span className="mb-1.5 flex size-8 items-center justify-center rounded-sm border border-border">
          <TechnologyIcon icon={item.icon} size={20} />
        </span>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={item.showInRadar} onChange={event => edit({ showInRadar: event.target.checked })} />
          Show in TechRadar
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={item.isPrimary} onChange={event => edit({ isPrimary: event.target.checked })} />
          Show in primary stack
        </label>
      </div>
    </>
  )
}

export function TechnologyEditor({ initial, icons, initialMedia }: {
  initial: EditorData<Registry>; icons: string[]; initialMedia: IconAsset[]
}) {
  const [media, setMedia] = useState(initialMedia)
  const [query, setQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")
  return (
    <ContentEditor name="technologies" title="Tech Stack" initial={initial}>
      {(document, change) => {
        const technologies = [...document.technologies].sort(byDisplayOrder)
        const categories = [...document.categories].sort(byDisplayOrder)
        const filter = categories.some(category => category.id === categoryFilter) ? categoryFilter : ""
        const search = query.trim().toLowerCase()
        const filtered = Boolean(search || filter)
        const matches = (item: Technology) =>
          (!filter || item.categoryId === filter) &&
          (!search || item.name.toLowerCase().includes(search) || (item.shortName ?? "").toLowerCase().includes(search))
        const primary = technologies.filter(item => item.isPrimary)
          .sort((a, b) => a.primarySortOrder - b.primarySortOrder || a.id.localeCompare(b.id))

        function editTechnologies(next: Technology[]) {
          const ordered = displayOrder(next)
          const newlyPrimary = ordered.find(tech => tech.isPrimary && !primary.some(item => item.id === tech.id))
          change({
            ...document,
            technologies: newlyPrimary
              ? ordered.map(tech => tech.id === newlyPrimary.id
                ? { ...tech, primarySortOrder: (primary.at(-1)?.primarySortOrder ?? -1) + 1 }
                : tech)
              : ordered,
          })
        }

        return (
          <>
            <section aria-labelledby="admin-categories" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="admin-categories" className="font-display text-2xl font-bold">Categories</h2>
                <button type="button" className={buttonStyle} onClick={() => change({
                  ...document,
                  categories: displayOrder([...categories, { id: crypto.randomUUID(), name: "", color: "#C47A8A", sortOrder: 0 }]),
                })}>Add category</button>
              </div>
              <EditList items={categories} empty="No categories. Add one before creating technologies."
                getName={item => item.name || "New category"} change={categories => change({ ...document, categories: displayOrder(categories) })}
                canRemove={category => {
                  const count = technologies.filter(item => item.categoryId === category.id).length
                  if (!count) return true
                  window.alert(`Reassign or remove the ${count} technologies using this category first.`)
                  return false
                }}
                render={(item, edit) => (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField label="Category name" value={item.name} change={name => edit({ name })} />
                    <label className="text-sm font-medium">Colour
                      <input type="color" className={`${fieldStyle} h-10`} value={item.color}
                        onChange={event => edit({ color: event.target.value })} />
                    </label>
                  </div>
                )} />
            </section>
            <section aria-labelledby="admin-primary" className="space-y-3">
              <h2 id="admin-primary" className="font-display text-2xl font-bold">Primary stack order</h2>
              <p className="text-sm text-muted-foreground">Select primary stack membership in each technology’s settings.</p>
              {primary.length ? (
                <ol className="divide-y divide-border rounded-sm border border-border bg-card">
                  {primary.map((tech, index) => (
                    <li key={tech.id} className="flex items-center justify-between gap-2 p-3 text-sm">
                      <span className="min-w-0 break-words">{tech.shortName || tech.name || "New technology"}</span>
                      <OrderButtons index={index} length={primary.length} name={tech.name || "new technology"}
                        onMove={direction => {
                          const order = new Map(moveItem(primary, index, direction).map((tech, i) => [tech.id, i]))
                          change({
                            ...document,
                            technologies: technologies.map(tech => ({ ...tech, primarySortOrder: order.get(tech.id) ?? 0 })),
                          })
                        }} />
                    </li>
                  ))}
                </ol>
              ) : <p className="text-sm text-muted-foreground">The primary stack is empty.</p>}
            </section>
            <section aria-labelledby="admin-technologies" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="admin-technologies" className="font-display text-2xl font-bold">Technologies</h2>
                <button type="button" className={buttonStyle} disabled={!categories.length} onClick={() => {
                  setQuery("")
                  setCategoryFilter("")
                  change({
                    ...document,
                    technologies: displayOrder([...technologies, {
                      id: crypto.randomUUID(), name: "", categoryId: filter || categories[0].id,
                      level: "Familiar", isPrimary: false, showInRadar: false, sortOrder: 0, primarySortOrder: 0,
                    }]),
                  })
                }}>Add technology</button>
              </div>
              <IconLibrary onUpload={asset => setMedia(current => [asset, ...current])} />
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Search technologies" value={query} change={setQuery} />
                <label className="text-sm font-medium">Filter by category
                  <select className={fieldStyle} value={filter} onChange={event => setCategoryFilter(event.target.value)}>
                    <option value="">All categories</option>
                    {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </label>
              </div>
              {filtered && <p className="text-xs text-muted-foreground">Clear the filters to reorder technologies.</p>}
              {filtered && !technologies.some(matches) && <p className="text-sm text-muted-foreground">No matching technologies.</p>}
              <EditList items={technologies} change={editTechnologies} reorder={!filtered} matches={matches}
                empty="No technologies."
                getName={item => {
                  const visibility = [item.showInRadar && "Radar", item.isPrimary && "Primary"].filter(Boolean)
                  return `${item.name || "New technology"} · ${visibility.join(" + ") || "Registry only"}`
                }}
                render={(item, edit) => <TechnologyFields item={item} edit={edit} categories={categories} icons={icons} media={media} />} />
            </section>
          </>
        )
      }}
    </ContentEditor>
  )
}
