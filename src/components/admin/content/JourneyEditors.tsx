"use client"

import { useState } from "react"
import { buttonStyle, ContentEditor, fieldStyle, type EditorData } from "./ContentEditor"
import { displayOrder, EditList, TextField } from "./CollectionFields"
import { byDisplayOrder, type ContentDocuments, type Experience } from "@/lib/cms/content-schema"

type TechnologyChoice = { id: string; name: string; draftOnly: boolean }

function DateFields({ startDate, endDate, education, change }: {
  startDate: string; endDate?: string | null; education?: boolean
  change: (patch: { startDate?: string; endDate?: string | null }) => void
}) {
  const placeholder = education ? "YYYY or YYYY-MM" : "YYYY-MM"
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <TextField label="Start date" value={startDate} placeholder={placeholder}
        change={startDate => change({ startDate })} />
      <TextField label="End date (optional)" value={endDate ?? ""} placeholder={placeholder}
        change={endDate => change({ endDate: endDate || null })} />
      <p className="text-xs text-muted-foreground sm:col-span-2">Use {placeholder}. Leave the end date blank for an ongoing entry.</p>
    </div>
  )
}

function TechnologyPicker({ choices, ids, change }: {
  choices: TechnologyChoice[]; ids: string[]; change: (ids: string[]) => void
}) {
  const [query, setQuery] = useState("")
  const selected = new Set(ids)
  const matches = choices.filter(choice => choice.name.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold">Technologies</legend>
      {ids.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {ids.map(id => (
            <li key={id}>
              <button type="button" className={buttonStyle} onClick={() => change(ids.filter(item => item !== id))}>
                Remove {choices.find(item => item.id === id)?.name ?? id} ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="block text-sm">Find a technology
        <input type="search" className={fieldStyle} value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <div className="max-h-44 overflow-auto rounded-sm border border-border px-3 py-2">
        {matches.map(choice => (
          <label key={choice.id} className="flex items-center gap-2 py-1 text-sm">
            <input type="checkbox" checked={selected.has(choice.id)}
              onChange={event => change(event.target.checked ? [...ids, choice.id] : ids.filter(id => id !== choice.id))} />
            {choice.name}{choice.draftOnly && <span className="text-xs text-muted-foreground">Draft only</span>}
          </label>
        ))}
        {!matches.length && <p className="text-sm text-muted-foreground">No matching technologies.</p>}
      </div>
    </fieldset>
  )
}

function ExperienceFields({ entry, edit, choices }: {
  entry: Experience; edit: (patch: Partial<Experience>) => void; choices: TechnologyChoice[]
}) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Job title" value={entry.title} change={title => edit({ title })} />
        <TextField label="Company" value={entry.company} change={company => edit({ company })} />
      </div>
      <TextField label="Employment type (optional)" value={entry.employmentType ?? ""}
        change={employmentType => edit({ employmentType: employmentType || null })} />
      <DateFields {...entry} change={edit} />
      <TextField label="Description" value={entry.description} multiline change={description => edit({ description })} />
      <section aria-label="Statistics" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Statistics</h3>
          <button type="button" className={buttonStyle} onClick={() => edit({
            statistics: [...entry.statistics, { id: crypto.randomUUID(), value: "", label: "" }],
          })}>Add statistic</button>
        </div>
        <EditList items={entry.statistics} empty="No statistics." getName={item => item.label || "New statistic"}
          change={statistics => edit({ statistics })} render={(item, change) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Value" value={item.value} change={value => change({ value })} />
              <TextField label="Label" value={item.label} change={label => change({ label })} />
            </div>
          )} />
      </section>
      <section aria-label="Achievements" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Achievements</h3>
          <button type="button" className={buttonStyle} onClick={() => edit({
            achievements: [...entry.achievements, { id: crypto.randomUUID(), title: "", description: "" }],
          })}>Add achievement</button>
        </div>
        <EditList items={entry.achievements} empty="No achievements." getName={item => item.title || "New achievement"}
          change={achievements => edit({ achievements })} render={(item, change) => (
            <>
              <TextField label="Achievement title" value={item.title} change={title => change({ title })} />
              <TextField label="Achievement description" multiline value={item.description}
                change={description => change({ description })} />
            </>
          )} />
      </section>
      <TechnologyPicker choices={choices} ids={entry.technologyIds} change={technologyIds => edit({ technologyIds })} />
    </>
  )
}

export function ExperienceEditor({ initial, choices }: {
  initial: EditorData<ContentDocuments["experience"]>; choices: TechnologyChoice[]
}) {
  return (
    <ContentEditor name="experience" title="Experience" initial={initial}>
      {(document, change) => {
        const entries = [...document.entries].sort(byDisplayOrder)
        return (
          <>
            <button type="button" className={buttonStyle} onClick={() => change({
              entries: displayOrder([...entries, {
                id: crypto.randomUUID(), title: "", company: "", startDate: "",
                description: "", sortOrder: 0, statistics: [], achievements: [], technologyIds: [],
              }]),
            })}>Add experience</button>
            <EditList items={entries} empty="No experience entries." getName={entry => entry.title || "New experience"}
              change={entries => change({ entries: displayOrder(entries) })}
              render={(entry, edit) => <ExperienceFields entry={entry} edit={edit} choices={choices} />} />
          </>
        )
      }}
    </ContentEditor>
  )
}

export function EducationEditor({ initial }: { initial: EditorData<ContentDocuments["education"]> }) {
  return (
    <ContentEditor name="education" title="Education" initial={initial}>
      {(document, change) => {
        const entries = [...document.entries].sort(byDisplayOrder)
        return (
          <>
            <button type="button" className={buttonStyle} onClick={() => change({
              entries: displayOrder([...entries, {
                id: crypto.randomUUID(), degree: "", institution: "", startDate: "", description: "", sortOrder: 0,
              }]),
            })}>Add education</button>
            <EditList items={entries} empty="No education entries." getName={entry => entry.degree || "New education"}
              change={entries => change({ entries: displayOrder(entries) })}
              render={(entry, edit) => (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField label="Degree or qualification" value={entry.degree} change={degree => edit({ degree })} />
                    <TextField label="Institution" value={entry.institution} change={institution => edit({ institution })} />
                  </div>
                  <TextField label="Specialisation (optional)" value={entry.specialisation ?? ""}
                    change={specialisation => edit({ specialisation: specialisation || null })} />
                  <DateFields {...entry} education change={edit} />
                  <TextField label="Description" value={entry.description} multiline change={description => edit({ description })} />
                </>
              )} />
          </>
        )
      }}
    </ContentEditor>
  )
}
