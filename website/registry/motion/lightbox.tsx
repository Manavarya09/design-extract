"use client"

// designlang motion: Lightbox.
// Written for the library; no third-party code.
// A thumbnail that expands to a full view and goes back to its place. The
// full view is laid out at once in a modal <dialog>; it is then put where the
// thumbnail is with a transform and carried to its own place by a kit spring
// (FLIP), while the scrim fades in step with it. Closing runs the same spring
// the other way, from wherever the picture is and at the speed it has, and
// the dialog closes when the picture is home. The thumbnail is hidden while
// its picture is away, so there is only ever one. Only transform, opacity and
// corner radius change. With reduced motion the full view fades in and
// closes at once. Give both sizes the same proportions.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useSpring } from "./lib/motion"

export type LightboxProps = {
  /** The picture: something that draws itself at any size, such as an SVG. It is drawn twice. */
  children: React.ReactNode
  /** The picture's name: the thumbnail's label and the full view's title. */
  label: string
  /** A line under the full view. */
  caption?: React.ReactNode
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** The spring's stiffness. */
  stiffness?: number
  /** The spring's damping. At about 2 x the square root of the stiffness it does not overshoot. */
  damping?: number
  /** How dark the scrim gets, from 0 to 1. */
  scrim?: number
  /** Classes for the thumbnail: its size. */
  className?: string
  /** Classes for the full view: its size. */
  fullClassName?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const FRAME = "block overflow-hidden border border-border bg-card text-card-foreground"

export function Lightbox({ children, label, caption, open: held, onOpenChange, stiffness = 322, damping = 36, scrim = 0.8, className, fullClassName }: LightboxProps) {
  const id = React.useId()
  const [own, setOwn] = React.useState(false)
  const open = held ?? own
  const dialog = React.useRef<HTMLDialogElement>(null)
  const thumb = React.useRef<HTMLButtonElement>(null)
  const full = React.useRef<HTMLDivElement>(null)
  const shade = React.useRef<HTMLDivElement>(null)
  const chrome = React.useRef<HTMLDivElement>(null)
  // Whether the picture is away from its thumbnail.
  const [away, setAway] = React.useState(false)
  const live = React.useRef({ open, scrim })
  live.current = { open, scrim }
  // From the full view's place to the thumbnail's: how far, and how much smaller.
  const path = React.useRef({ x: 0, y: 0, scale: 1, small: 0, large: 0 })

  const set = React.useCallback(
    (next: boolean) => {
      if (held === undefined) setOwn(next)
      onOpenChange?.(next)
    },
    [held, onOpenChange]
  )

  // p runs from 0 (at the thumbnail) to 1 (full view).
  const paint = React.useCallback(([p]: number[]) => {
    const el = full.current
    if (!el) return
    const { x, y, scale, small, large } = path.current
    const size = scale + (1 - scale) * p
    el.style.transform = `translate(${(x * (1 - p)).toFixed(2)}px, ${(y * (1 - p)).toFixed(2)}px) scale(${size.toFixed(4)})`
    // The corner is scaled with the picture; this keeps it the thumbnail's, then the full view's.
    el.style.borderRadius = `${((small + (large - small) * p) / Math.max(size, 0.01)).toFixed(2)}px`
    const shown = Math.min(Math.max(p, 0), 1)
    if (shade.current) shade.current.style.opacity = String(shown * live.current.scrim)
    if (chrome.current) chrome.current.style.opacity = String(Math.min(Math.max((p - 0.5) * 2, 0), 1))
  }, [])
  const spring = useSpring([0], { stiffness, damping }, paint, {
    name: "expand",
    onRest: () => {
      if (live.current.open) return
      if (dialog.current?.open) dialog.current.close()
      setAway(false)
    },
  })

  const measure = () => {
    const from = thumb.current
    const el = full.current
    if (!from || !el) return
    el.style.transform = ""
    el.style.borderRadius = ""
    const a = from.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    if (!b.width) return
    path.current = {
      x: a.left + a.width / 2 - (b.left + b.width / 2),
      y: a.top + a.height / 2 - (b.top + b.height / 2),
      scale: a.width / b.width,
      small: parseFloat(getComputedStyle(from).borderTopLeftRadius) || 0,
      large: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
    }
  }

  const before = React.useRef(open)
  useIsoEffect(() => {
    if (before.current === open) return
    before.current = open
    const el = dialog.current
    if (!el) return
    if (open) {
      const fresh = !el.open
      if (fresh) el.showModal()
      measure()
      if (fresh) spring.jump([0])
      setAway(true)
      spring.to([1])
    } else if (el.open) {
      measure()
      paint(spring.get())
      spring.to([0])
    }
  }, [open, spring, paint])

  return (
    <>
      <button
        ref={thumb}
        type="button"
        aria-label={`${label}. Open the full view.`}
        aria-haspopup="dialog"
        onClick={() => set(true)}
        className={cn(FRAME, "cursor-zoom-in rounded-button p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", away && "opacity-0", className)}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        // Escape asks to close; the dialog itself closes when the picture is home.
        onCancel={(event) => {
          if (!event.cancelable) return
          event.preventDefault()
          set(false)
        }}
        onClose={() => {
          if (live.current.open) set(false)
          spring.jump([0])
          setAway(false)
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 text-foreground outline-none backdrop:bg-transparent motion-reduce:opacity-0 motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:open:opacity-100 motion-reduce:starting:open:opacity-0"
      >
        <div ref={shade} aria-hidden="true" className="absolute inset-0 bg-background opacity-0" onClick={() => set(false)} />
        <div className="pointer-events-none relative grid h-full place-items-center p-4">
          <div className="pointer-events-auto grid w-full max-w-2xl gap-3">
            <div ref={full} data-motion-track="" className={cn(FRAME, "w-full rounded-card shadow-xl will-change-transform", fullClassName)}>
              {children}
            </div>
            <div ref={chrome} className="flex items-start justify-between gap-4 opacity-0">
              <div className="min-w-0 text-sm">
                <h2 id={`${id}-title`} className="font-medium">
                  {label}
                </h2>
                {caption ? <p className="mt-1 text-muted-foreground">{caption}</p> : null}
              </div>
              <button
                type="button"
                onClick={() => set(false)}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-button border border-input bg-background px-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  )
}
