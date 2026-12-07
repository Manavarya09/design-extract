"use client"

// designlang motion: Command palette.
// Written for the library; no third-party code.
// A palette on the browser's own modal <dialog>. It appears almost at once:
// a short fade from 98% of its size on a curve that does most of its work in
// the first frames, and it leaves faster (CSS only: @starting-style for the
// entrance, allow-discrete on display and overlay for the exit, so closing
// mid-entrance turns it round). As you type, the list is replaced at once
// and the panel's height follows it on a spring: the panel is put back to
// the height it had with a transform and released (FLIP through the kit),
// with its contents scaled the other way so the text keeps its shape. Type
// again mid-flight and it sets off from the height it has, at the speed it
// has. No layout property is animated. With reduced motion it fades, and
// the height changes at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useFlip } from "./lib/motion"

export type Command = {
  id: string
  label: string
  /** A word on the right, such as the section it belongs to. */
  hint?: string
  /** Other words that should find it. */
  keywords?: string
}

export type CommandPaletteProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  commands: Command[]
  onSelect?: (id: string) => void
  /** What has been typed, when you hold it yourself. */
  query?: string
  onQueryChange?: (query: string) => void
  /** The input's name and placeholder. */
  label?: string
  /** Opens and closes on Ctrl K or Command K. */
  shortcut?: boolean
  /** Milliseconds to appear. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The size it appears from, where 1 is full size. */
  scale?: number
  /** The stiffness of the spring the height follows the results on. */
  stiffness?: number
  /** Its damping. At about 2 x the square root of the stiffness it does not overshoot. */
  damping?: number
  className?: string
}

export function CommandPalette({
  open,
  onOpenChange,
  commands,
  onSelect,
  query: held,
  onQueryChange,
  label = "Search or run a command",
  shortcut = true,
  duration = 150,
  exitDuration = 100,
  scale = 0.98,
  stiffness = 1400,
  damping = 67,
  className,
}: CommandPaletteProps) {
  const id = React.useId()
  const dialog = React.useRef<HTMLDialogElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const [own, setOwn] = React.useState("")
  const query = held ?? own
  const [active, setActive] = React.useState(0)
  const flipper = useFlip(dialog, { spring: { stiffness, damping } }, { name: "height" })

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = commands.filter((c) => {
    const text = `${c.label} ${c.hint || ""} ${c.keywords || ""}`.toLowerCase()
    return words.every((w) => text.includes(w))
  })
  const at = Math.min(active, Math.max(results.length - 1, 0))

  // Measure the panel just before a different list is drawn, whoever changed it.
  const signature = results.map((c) => c.id).join(" ")
  const seen = React.useRef(signature)
  if (seen.current !== signature) {
    seen.current = signature
    flipper.read()
  }

  const type = (next: string) => {
    setActive(0)
    if (held === undefined) setOwn(next)
    onQueryChange?.(next)
  }

  React.useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  const live = React.useRef({ open, onOpenChange })
  live.current = { open, onOpenChange }
  React.useEffect(() => {
    if (!shortcut) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      live.current.onOpenChange(!live.current.open)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [shortcut])

  React.useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" })
  }, [at, signature])

  const choose = (command: Command | undefined) => {
    if (!command) return
    onOpenChange(false)
    onSelect?.(command.id)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const count = results.length
    if (event.key === "ArrowDown" && count) setActive((at + 1) % count)
    else if (event.key === "ArrowUp" && count) setActive((at - 1 + count) % count)
    else if (event.key === "Enter") choose(results[at])
    else return
    event.preventDefault()
  }

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      data-motion-track=""
      onClose={() => {
        onOpenChange(false)
        type("")
      }}
      // A press on the scrim lands on the dialog element itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false)
      }}
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--from": String(scale) } as React.CSSProperties}
      className={cn(
        "mx-auto mt-[12vh] mb-auto max-h-none w-[min(32rem,calc(100vw-2rem))] overflow-visible border-0 bg-transparent p-0 text-popover-foreground outline-none",
        // Closed: where it leaves to, and how long leaving takes.
        "scale-(--from) opacity-0 transition-[opacity,scale,overlay,display] transition-discrete duration-(--out) ease-[cubic-bezier(0,0,0,1)]",
        // Open: where it rests, and how long arriving takes.
        "open:scale-100 open:opacity-100 open:duration-(--in)",
        // Where it arrives from.
        "starting:open:scale-(--from) starting:open:opacity-0",
        // With reduced motion it fades and does not grow.
        "motion-reduce:scale-100 motion-reduce:starting:open:scale-100",
        "backdrop:bg-background/70 backdrop:opacity-0 backdrop:transition-[opacity,overlay,display] backdrop:transition-discrete backdrop:duration-(--out) backdrop:ease-linear",
        "open:backdrop:opacity-100 open:backdrop:duration-(--in) starting:open:backdrop:opacity-0",
        className
      )}
    >
      {/* The panel is what stretches; its contents are scaled the other way. */}
      <div data-flip="panel" className="overflow-hidden rounded-card border border-border bg-popover shadow-xl">
        <div data-flip-counter="">
          <div className="relative">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground">
              <path d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM14 14l-3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {/* The line under the input is the field's own edge. */}
            <input
              type="text"
              role="combobox"
              aria-label={label}
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={results[at] ? `${id}-${results[at].id}` : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              placeholder={label}
              value={query}
              onChange={(event) => type(event.target.value)}
              onKeyDown={onKeyDown}
              className="block h-13 w-full border-0 border-b border-input bg-transparent pr-4 pl-11 text-base text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div ref={list} id={`${id}-list`} role="listbox" aria-label="Commands" className="max-h-[min(22rem,55vh)] overflow-y-auto p-1.5">
            {results.map((command, i) => (
              <div
                key={command.id}
                id={`${id}-${command.id}`}
                role="option"
                aria-selected={i === at}
                onPointerMove={() => {
                  if (i !== at) setActive(i)
                }}
                onClick={() => choose(command)}
                className="group flex h-10 cursor-pointer items-center justify-between gap-4 rounded-[calc(var(--button-radius,calc(var(--radius)-2px))-2px)] px-2.5 text-sm select-none aria-selected:bg-foreground/10"
              >
                <span className="truncate">{command.label}</span>
                {command.hint ? <span className="shrink-0 text-xs text-muted-foreground group-aria-selected:text-foreground">{command.hint}</span> : null}
              </div>
            ))}
            {results.length ? null : (
              <p role="status" className="px-2.5 py-3 text-sm text-muted-foreground">
                Nothing matches. Try a name, a room or a task.
              </p>
            )}
          </div>
        </div>
      </div>
    </dialog>
  )
}
