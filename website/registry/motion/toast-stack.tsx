"use client"

// designlang motion: Toast stack.
// Written for the library; no third-party code.
// A pile of toasts. The newest sits in front; each older one is a step
// smaller and a step higher, so its top edge shows behind, and only three
// are visible. A new toast slides in from below and the rest tuck back one
// step; dismiss one and the rest come forward. Point at the pile, or move
// focus into it, and it fans out into a list you can read, with the toasts'
// lifetimes paused. Every toast's place is a pair of CSS variables set from
// its position in the pile, moved with CSS transitions on translate and
// scale, so any change mid-flight carries on from where each toast is. The
// kit keeps a dismissed toast in the page until it has faded. With reduced
// motion the toasts change place at once and only fade.
//
// It sits at the bottom of its nearest positioned ancestor. Pass
// className="fixed" to pin it to the screen instead.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, usePresence, useReducedMotion } from "./lib/motion"

export type StackToast = { id: string; title: string; description?: string }

export type ToastStackProps = {
  /** The toasts, oldest first. */
  toasts: StackToast[]
  onDismiss: (id: string) => void
  /** Milliseconds for a toast to arrive and for the pile to rearrange. */
  duration?: number
  /** Milliseconds for a dismissed toast to leave. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Pixels each older toast shows above the one in front of it, and the gap when fanned out. */
  distance?: number
  /** How much smaller each older toast is, where 0.05 is 5%. */
  shrink?: number
  /** How many toasts show. */
  visible?: number
  /** Milliseconds a toast stays before it is dismissed by itself. 0 keeps it. */
  lifetime?: number
  /** The name of the region for screen readers. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

type Entry = { toast: StackToast; gone: boolean; appear: boolean }

export function ToastStack({
  toasts,
  onDismiss,
  duration = 400,
  exitDuration = 200,
  easing = "ease",
  distance = 14,
  shrink = 0.05,
  visible = 3,
  lifetime = 4000,
  label = "Notifications",
  className,
}: ToastStackProps) {
  const reduced = useReducedMotion()
  const [hover, setHover] = React.useState(false)
  const [focus, setFocus] = React.useState(false)
  const expanded = hover || focus
  const [heights, setHeights] = React.useState<Record<string, number>>({})
  const [, redraw] = React.useState(0)

  // Everything on screen, oldest first: the toasts given, and the dismissed
  // ones that are still leaving.
  const entries = React.useRef<Entry[] | null>(null)
  if (!entries.current) entries.current = toasts.map((toast) => ({ toast, gone: false, appear: false }))
  else {
    const given = new Map(toasts.map((t) => [t.id, t]))
    const next: Entry[] = entries.current.map((e) => (given.has(e.toast.id) ? { ...e, toast: given.get(e.toast.id)!, gone: false } : { ...e, gone: true }))
    const known = new Set(next.map((e) => e.toast.id))
    for (const toast of toasts) if (!known.has(toast.id)) next.push({ toast, gone: false, appear: true })
    entries.current = next
  }
  const exited = React.useCallback((id: string) => {
    entries.current = (entries.current || []).filter((e) => e.toast.id !== id)
    setHeights(({ [id]: _, ...rest }) => rest)
    redraw((n) => n + 1)
  }, [])
  const measured = React.useCallback((id: string, height: number) => setHeights((h) => (h[id] === height ? h : { ...h, [id]: height })), [])

  // Each toast's place, counted from the newest. A leaving toast keeps the
  // place it had and does not count for the others.
  const rows: (Entry & { index: number; offset: number })[] = []
  let index = 0
  let offset = 0
  let front = 0
  let fanned = 0
  for (let k = entries.current.length - 1; k >= 0; k--) {
    const entry = entries.current[k]
    rows[k] = { ...entry, index, offset }
    if (entry.gone) continue
    const height = heights[entry.toast.id] || 0
    if (index === 0) front = height
    if (index < visible) fanned = offset + height
    offset += height + distance
    index += 1
  }

  return (
    <section
      aria-label={label}
      data-expanded={expanded ? "" : undefined}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false)
      }}
      // Tall enough to keep the pointer inside while the toasts are fanned out.
      style={{ height: (expanded ? fanned : front) || undefined }}
      className={cn("absolute right-4 bottom-4 left-4 z-10 min-h-14 sm:left-auto sm:w-88", !rows.length && "pointer-events-none", className)}
    >
      <ol aria-live="polite" aria-relevant="additions text" className="contents">
        {rows.map(({ toast, gone, appear, index: i, offset: up }, k) => (
          <Row
            key={toast.id}
            toast={toast}
            gone={gone}
            appear={appear}
            track={k === 0}
            front={i === 0}
            hidden={i >= visible}
            paused={expanded}
            lifetime={lifetime}
            onDismiss={onDismiss}
            onExited={exited}
            onHeight={measured}
            style={
              {
                "--y": `${expanded ? -up : -distance * i}px`,
                "--s": String(expanded ? 1 : Math.max(1 - shrink * i, 0.1)),
                "--o": i < visible ? "1" : "0",
                "--c": i === 0 || expanded ? "1" : "0",
                "--in": `${reduced ? Math.min(duration, 150) : duration}ms`,
                "--out": `${reduced ? Math.min(exitDuration, 150) : exitDuration}ms`,
                "--ease": easing,
              } as React.CSSProperties
            }
          />
        ))}
      </ol>
    </section>
  )
}

function Row({
  toast,
  gone,
  appear,
  track,
  front,
  hidden,
  paused,
  lifetime,
  onDismiss,
  onExited,
  onHeight,
  style,
}: {
  toast: StackToast
  gone: boolean
  appear: boolean
  track: boolean
  front: boolean
  hidden: boolean
  paused: boolean
  lifetime: number
  onDismiss: (id: string) => void
  onExited: (id: string) => void
  onHeight: (id: string, height: number) => void
  style: React.CSSProperties
}) {
  const ref = React.useRef<HTMLLIElement>(null)
  const { mounted, state } = usePresence(!gone, ref)
  const { id } = toast

  React.useEffect(() => {
    if (!mounted) onExited(id)
  }, [mounted, id, onExited])
  useIsoEffect(() => {
    if (ref.current) onHeight(id, ref.current.offsetHeight)
  })
  React.useEffect(() => {
    if (gone || paused || lifetime <= 0) return
    return after(lifetime, () => onDismiss(id))
  }, [gone, paused, lifetime, id, onDismiss])

  if (!mounted) return null
  return (
    <li
      ref={ref}
      data-state={state}
      data-front={front ? "" : undefined}
      data-appear={appear ? "" : undefined}
      data-motion-track={track ? "" : undefined}
      aria-hidden={hidden || undefined}
      style={style}
      className={cn(
        "absolute inset-x-0 bottom-0 origin-top rounded-card border border-border bg-popover text-popover-foreground shadow-lg",
        // Its place in the pile, and how it gets there.
        "translate-y-(--y) scale-(--s) opacity-(--o) transition-[translate,scale,opacity] duration-(--in) ease-(--ease)",
        // A new toast arrives from its own height below.
        "data-appear:starting:translate-y-full data-appear:starting:opacity-0",
        // A dismissed toast fades; the one in front also drops away.
        "data-[state=closed]:opacity-0 data-[state=closed]:duration-(--out) data-front:data-[state=closed]:translate-y-full",
        // With reduced motion places change at once and only opacity fades.
        "motion-reduce:transition-[opacity] motion-reduce:data-appear:starting:translate-y-(--y) motion-reduce:data-front:data-[state=closed]:translate-y-(--y)",
        (hidden || state === "closed") && "pointer-events-none"
      )}
    >
      {/* What a tucked toast says is hidden, so no clipped line shows above the front one. */}
      <div className="flex items-center gap-3 py-3 pr-2 pl-3.5 opacity-(--c) transition-opacity duration-(--in) ease-(--ease) motion-reduce:duration-150">
        <div className="min-w-0 flex-1 text-sm">
          <p className="truncate font-medium">{toast.title}</p>
          {toast.description ? <p className="truncate text-muted-foreground">{toast.description}</p> : null}
        </div>
        <button
          type="button"
          aria-label={`Dismiss: ${toast.title}`}
          tabIndex={hidden ? -1 : 0}
          onClick={(event) => {
            // Dismissed from the keyboard, focus moves to the next toast and the pile stays open.
            const li = ref.current
            if (event.detail === 0 && li) (li.previousElementSibling ?? li.nextElementSibling)?.querySelector("button")?.focus({ preventScroll: true })
            onDismiss(id)
          }}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-button text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
            <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </li>
  )
}
