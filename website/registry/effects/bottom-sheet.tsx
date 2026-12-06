"use client"

// Written for this library by the designlang author; no third-party code.
// designlang effects: Bottom sheet. Reworked from one of our own apps.
// A panel that rises from the bottom edge over a softened page. Its handle
// follows a drag, and letting go far enough down, or with a quick flick,
// closes it; otherwise it settles back. Where there is room it is a centred
// dialog instead. Either way it is a real dialog: focus moves in, Tab stays
// in, Escape closes, the page behind is inert, and focus goes back to where
// it was. Only translate, scale and opacity move.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion } from "./lib/fx"

export type BottomSheetProps = {
  /** Whether the sheet is showing. */
  open: boolean
  /** Asked for by Escape, the backdrop, the handle and a drag or flick down. */
  onClose: () => void
  /** Accessible name of the dialog. */
  label?: string
  /** A sheet from the bottom, a centred dialog, or a dialog only where there is room. */
  mode?: "auto" | "sheet" | "dialog"
  /** In "auto", the width in pixels from which it is a dialog. */
  dialogAt?: number
  /** "auto" fits the content; up to 1 is a share of the space, above 1 is pixels. */
  height?: "auto" | number
  /** Corner radius, in pixels. */
  radius?: number
  /** Show the handle at the top of the sheet. It is also the thing to drag. */
  handle?: boolean
  /** Escape, the backdrop, the handle and dragging may close it. */
  dismissible?: boolean
  /** How far down the sheet must be dragged to close, in pixels. */
  closeDistance?: number
  /** A flick down faster than this closes it whatever the distance, in pixels a second. */
  closeSpeed?: number
  /** Seconds the rise and the fall take. */
  duration?: number
  /** How much the page behind is veiled, 0 to 1. */
  dim?: number
  /** Fill the nearest positioned ancestor instead of the window. */
  contained?: boolean
  /** Move focus into the sheet when it opens, and back when it closes. */
  autoFocus?: boolean
  /** Extra classes for the panel. */
  className?: string
  children?: React.ReactNode
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
/** Quick away, slow to settle, no bounce. */
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)"
const STOPS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function BottomSheet({
  open,
  onClose,
  label = "Sheet",
  mode = "auto",
  dialogAt = 768,
  height = "auto",
  radius = 28,
  handle = true,
  dismissible = true,
  closeDistance = 110,
  closeSpeed = 650,
  duration = 0.45,
  dim = 0.5,
  contained = false,
  autoFocus = true,
  className,
  children,
}: BottomSheetProps) {
  const layer = React.useRef<HTMLDivElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const shade = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  // Kept in the page while it falls away; "live" is the pose it is moving to.
  const [shown, setShown] = React.useState(open)
  const [live, setLive] = React.useState(false)
  const [span, setSpan] = React.useState(0)
  const ask = React.useRef(onClose)
  ask.current = onClose

  React.useEffect(() => {
    if (open) {
      setShown(true)
      if (reduced) {
        setLive(true)
        return
      }
      // Two frames, so the closed pose is painted before the open one is asked for.
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setLive(true))
      })
      return () => cancelAnimationFrame(frame)
    }
    setLive(false)
    if (reduced) {
      setShown(false)
      return
    }
    const timer = window.setTimeout(() => setShown(false), duration * 1000 + 60)
    return () => window.clearTimeout(timer)
  }, [open, reduced, duration])

  // The room it has, measured when it appears and when that room changes.
  useIsoEffect(() => {
    const el = layer.current
    if (!shown || !el) return
    const fit = () => setSpan(el.clientWidth)
    fit()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit)
    observer?.observe(el)
    return () => observer?.disconnect()
  }, [shown])

  const wide = mode === "dialog" || (mode === "auto" && span >= dialogAt)

  // While it is open: everything else is inert, keys are heard, focus is kept in.
  React.useEffect(() => {
    const el = layer.current
    const box = panel.current
    if (!open || !shown || !el || !box) return
    const before = document.activeElement as HTMLElement | null
    const quiet: HTMLElement[] = []
    for (let node: HTMLElement = el; node.parentElement && node !== document.body; node = node.parentElement) {
      for (const other of Array.from(node.parentElement.children)) {
        if (other !== node && other instanceof HTMLElement && !other.inert) {
          other.inert = true
          quiet.push(other)
        }
      }
    }
    if (autoFocus) (box.querySelector<HTMLElement>("[autofocus], [data-autofocus]") || box).focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && dismissible) {
        event.preventDefault()
        ask.current()
      } else if (event.key === "Tab") {
        const stops = Array.from(box.querySelectorAll<HTMLElement>(STOPS))
        const at = document.activeElement
        if (!stops.length) event.preventDefault()
        else if (event.shiftKey && (at === stops[0] || at === box)) {
          event.preventDefault()
          stops[stops.length - 1].focus()
        } else if (!event.shiftKey && at === stops[stops.length - 1]) {
          event.preventDefault()
          stops[0].focus()
        }
      }
    }
    document.addEventListener("keydown", onKey)
    const page = contained ? null : document.body
    const flow = page ? page.style.overflow : ""
    if (page) page.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      if (page) page.style.overflow = flow
      for (const other of quiet) other.inert = false
      const at = document.activeElement
      const ours = !at || at === document.body || el.contains(at)
      if (autoFocus && ours && before && before.isConnected) before.focus({ preventScroll: true })
    }
  }, [open, shown, dismissible, contained, autoFocus])

  // Dragging the handle. The sheet's height is read once, when the drag starts;
  // after that every move only writes translate and opacity.
  const drag = React.useRef<{ id: number; y: number; dy: number; height: number; moved: boolean; trail: [number, number][] } | null>(null)
  const dragged = React.useRef(false)
  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    dragged.current = false
    if (!dismissible || event.button !== 0 || !event.isPrimary) return
    drag.current = { id: event.pointerId, y: event.clientY, dy: 0, height: panel.current?.offsetHeight || 1, moved: false, trail: [] }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    d.dy = event.clientY - d.y
    if (!d.moved && Math.abs(d.dy) < 4) return
    d.moved = true
    d.trail.push([event.timeStamp, d.dy])
    if (d.trail.length > 5) d.trail.shift()
    if (reduced || !panel.current) return
    // Upwards it resists; downwards it follows the finger.
    const pull = d.dy > 0 ? d.dy : d.dy * 0.12
    panel.current.style.transition = "none"
    panel.current.style.translate = `0 ${pull.toFixed(1)}px`
    if (shade.current) {
      shade.current.style.transition = "none"
      shade.current.style.opacity = String(1 - clamp(pull / d.height) * 0.7)
    }
  }
  const release = (event: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (!d.moved) return
    dragged.current = true
    // Hand the styles back, so it travels on from where the finger left it.
    for (const el of [panel.current, shade.current]) {
      if (!el) continue
      el.style.transition = ""
      el.style.translate = ""
      el.style.opacity = ""
    }
    const first = d.trail[0]
    const last = d.trail[d.trail.length - 1]
    const speed = first && last && last[0] > first[0] ? ((last[1] - first[1]) / (last[0] - first[0])) * 1000 : 0
    if (!cancelled && (d.dy > closeDistance || (speed > closeSpeed && d.dy > 12))) onClose()
  }

  if (!shown) return null

  const size = height === "auto" ? undefined : height <= 1 ? `${height * 100}%` : `${height}px`
  const time: React.CSSProperties = { transitionDuration: reduced ? "0s" : `${duration}s`, transitionTimingFunction: EASE }
  const glow = "color-mix(in oklab, var(--primary) 60%, transparent)"

  return (
    <div
      ref={layer}
      inert={!open}
      className={cn("inset-0 z-50 overflow-hidden", contained ? "absolute" : "fixed", wide && "grid place-items-center p-6", !live && "pointer-events-none")}
    >
      <div
        ref={shade}
        aria-hidden="true"
        onClick={dismissible ? onClose : undefined}
        className={cn("absolute inset-0 transition-opacity motion-reduce:transition-none", live ? "opacity-100" : "opacity-0")}
        style={{ ...time, background: `color-mix(in oklab, var(--background) ${Math.round(clamp(dim) * 100)}%, transparent)`, backdropFilter: "blur(2px)", WebkitBackdropFilter: "blur(2px)" }}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn(
          "flex w-full flex-col overflow-hidden border border-border bg-card text-foreground outline-none transition-[translate,scale,opacity] motion-reduce:transition-none",
          wide ? "relative" : "absolute inset-x-0 bottom-0 mx-auto max-w-[40rem] border-b-0",
          wide ? (live ? "translate-y-0 scale-100 opacity-100" : "translate-y-3 scale-[0.96] opacity-0") : live ? "translate-y-0" : "translate-y-full",
          className
        )}
        style={{
          ...time,
          height: size,
          maxHeight: wide ? "100%" : "calc(100% - 12px)",
          maxWidth: wide ? 480 : undefined,
          borderRadius: wide ? radius : `${radius}px ${radius}px 0 0`,
          boxShadow: wide ? `0 30px 80px -36px ${glow}` : `0 -22px 60px -40px ${glow}`,
        }}
      >
        {!wide && handle ? (
          <button
            type="button"
            aria-label="Close"
            disabled={!dismissible}
            className={cn("group flex h-7 w-full shrink-0 touch-none justify-center rounded-t-[inherit] pt-2.5 enabled:cursor-grab enabled:active:cursor-grabbing", FOCUS)}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(event) => release(event, false)}
            onPointerCancel={(event) => release(event, true)}
            onClick={() => {
              // The click that ends a drag is not a press on the handle.
              if (!dragged.current) onClose()
              dragged.current = false
            }}
          >
            <span aria-hidden="true" className="h-[5px] w-10 rounded-full bg-muted-foreground opacity-50 transition-opacity motion-reduce:transition-none group-hover:opacity-80" />
          </button>
        ) : (
          // Without the handle the content still starts a little below the edge.
          <div aria-hidden="true" className="h-3 shrink-0" />
        )}
        {wide && dismissible ? (
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={cn("absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full border border-border bg-card text-foreground hover:bg-background", FOCUS)}
          >
            <svg viewBox="0 0 14 14" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="m3 3 8 8m0-8-8 8" />
            </svg>
          </button>
        ) : null}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  )
}
