import { useEffect, useRef, type ReactNode } from "react"
import { FaArrowDown, FaArrowUp } from "react-icons/fa"
import { buttonStyle, fieldStyle } from "./ContentEditor"

export function TextField({ label, value, change, multiline, placeholder }: {
  label: string; value: string; change: (value: string) => void; multiline?: boolean; placeholder?: string
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      {multiline
        ? <textarea rows={3} className={fieldStyle} value={value}
            onChange={event => change(event.target.value)} />
        : <input className={fieldStyle} value={value} placeholder={placeholder}
            onChange={event => change(event.target.value)} />}
    </label>
  )
}

export function updateItem<T extends { id: string }>(items: T[], id: string, patch: Partial<T>) {
  return items.map(item => item.id === id ? { ...item, ...patch } : item)
}

export function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
  const result = [...items]
  const target = index + direction
  if (target >= 0 && target < items.length) {
    [result[index], result[target]] = [result[target], result[index]]
  }
  return result
}

export function displayOrder<T extends { sortOrder: number }>(items: T[]) {
  return items.map((item, index) => ({ ...item, sortOrder: index }))
}

export function OrderButtons({ name, index, length, onMove }: {
  name: string; index: number; length: number; onMove: (direction: -1 | 1) => void
}) {
  return (
    <div className="flex gap-1">
      <button type="button" className={buttonStyle} aria-label={`Move ${name} up`}
        disabled={index === 0} onClick={() => onMove(-1)}><FaArrowUp aria-hidden="true" /></button>
      <button type="button" className={buttonStyle} aria-label={`Move ${name} down`}
        disabled={index === length - 1} onClick={() => onMove(1)}><FaArrowDown aria-hidden="true" /></button>
    </div>
  )
}

export function EditList<T extends { id: string }>({
  items, change, getName, empty, render, reorder = true, canRemove, matches,
}: {
  items: T[]; change: (items: T[]) => void; getName: (item: T) => string; empty: string
  render: (item: T, edit: (patch: Partial<T>) => void) => ReactNode
  reorder?: boolean; canRemove?: (item: T) => boolean
  matches?: (item: T) => boolean
}) {
  const list = useRef<HTMLUListElement>(null)
  const previous = useRef(new Set(items.map(item => item.id)))
  useEffect(() => {
    const added = items.filter(item => !previous.current.has(item.id))
    previous.current = new Set(items.map(item => item.id))
    if (added.length !== 1) return
    const details = list.current?.querySelector<HTMLDetailsElement>(`details[data-entry-id="${added[0].id}"]`)
    if (!details) return
    details.open = true
    const summary = details.querySelector("summary")
    summary?.focus({ preventScroll: true })
    summary?.scrollIntoView({ block: "nearest" })
  }, [items])

  if (!items.length) return <p className="rounded-sm border border-dashed border-border p-4 text-sm text-muted-foreground">{empty}</p>
  return (
    <ul ref={list} className="space-y-2">
      {items.map((item, index) => {
        const name = getName(item)
        return (
          <li key={item.id} className={`rounded-sm border border-border bg-card ${matches && !matches(item) ? "hidden has-[details[open]]:list-item" : ""}`}>
            <details data-entry-id={item.id}>
              <summary className="cursor-pointer break-words px-4 py-3 text-sm font-semibold">{name}</summary>
              <div className="space-y-4 border-t border-border p-4">
                {render(item, patch => change(updateItem(items, item.id, patch)))}
                <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-3">
                  {reorder && <OrderButtons name={name} index={index} length={items.length}
                    onMove={direction => change(moveItem(items, index, direction))} />}
                  <button type="button" className={`${buttonStyle} ml-auto text-destructive`}
                    onClick={() => {
                      if ((canRemove?.(item) ?? true) && window.confirm(`Remove “${name}” from this collection?`)) {
                        change(items.filter(entry => entry.id !== item.id))
                      }
                    }}>Remove</button>
                </div>
              </div>
            </details>
          </li>
        )
      })}
    </ul>
  )
}
