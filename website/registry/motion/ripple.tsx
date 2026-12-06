"use client"

// designlang motion: Ripple.
// Written for the library; no third-party code.
// A button where ink spreads from the point that was touched. Each press adds
// a circle centred on the pointer, big enough to reach the farthest corner,
// which grows from a fifth of its size while the button is held and fades
// once it is let go. A quick tap still shows: the fade waits until the ink
// has been on screen for a moment. Presses can overlap; each circle is its
// own Web Animation, started through the kit so slow motion reaches it, and
// only scale and opacity are animated. From the keyboard the ink starts at
// the centre. With reduced motion nothing spreads: the whole button tints at
// once while it is held.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate, useReducedMotion } from "./lib/motion"

export type RippleProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** Milliseconds the ink takes to spread. */
  duration?: number
  /** Milliseconds it takes to fade after the release. */
  exitDuration?: number
  /** The curve of the spread, as CSS. */
  easing?: string
  /** Show it pressed, whatever the pointer is doing. */
  pressed?: boolean
}

type Ink = { id: number; x: number; y: number; r: number }

// The least time ink stays before it starts to fade, so a tap is seen.
const LEAST = 225

export function Ripple({ duration = 450, exitDuration = 250, easing = "cubic-bezier(0.2, 0, 0, 1)", pressed, className, children, onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onKeyDown, onKeyUp, onBlur, ...props }: RippleProps) {
  const reduced = useReducedMotion()
  const root = React.useRef<HTMLButtonElement>(null)
  const [inks, setInks] = React.useState<Ink[]>([])
  const next = React.useRef(0)
  const live = React.useRef(new Map<number, { el: HTMLElement; grow: Animation | null; leaving: boolean }>())
  const feel = React.useRef({ duration, exitDuration, easing, reduced })
  feel.current = { duration, exitDuration, easing, reduced }

  const remove = React.useCallback((id: number) => {
    live.current.delete(id)
    setInks((list) => list.filter((ink) => ink.id !== id))
  }, [])

  /** Ink at a point, given as a share of the button's width and height. */
  const press = React.useCallback((at?: { clientX: number; clientY: number } | null, share = [0.5, 0.5]) => {
    const el = root.current
    if (!el) return
    const box = el.getBoundingClientRect()
    const x = at ? at.clientX - box.left : box.width * share[0]
    const y = at ? at.clientY - box.top : box.height * share[1]
    const r = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 8
    next.current += 1
    setInks((list) => [...list, { id: next.current, x, y, r }])
  }, [])

  const release = React.useCallback(() => {
    for (const [id, ink] of live.current) {
      if (ink.leaving) continue
      ink.leaving = true
      const now = feel.current
      if (now.reduced) {
        remove(id)
        continue
      }
      const shown = Number(ink.grow?.currentTime ?? LEAST)
      const fade = animate(ink.el, [{ opacity: 1 }, { opacity: 0 }], { duration: now.exitDuration, delay: Math.max(0, LEAST - shown), easing: "linear", fill: "forwards" })
      if (fade) fade.finished.then(() => remove(id), () => remove(id))
      else remove(id)
    }
  }, [remove])

  // A new circle starts to grow as soon as it is in the page.
  const mount = (ink: Ink) => (el: HTMLSpanElement | null) => {
    if (!el || live.current.has(ink.id)) return
    const now = feel.current
    const grow = now.reduced ? null : animate(el, [{ scale: "0.2" }, { scale: "1" }], { duration: now.duration, easing: now.easing, fill: "forwards" })
    live.current.set(ink.id, { el, grow, leaving: false })
  }

  const was = React.useRef(false)
  React.useEffect(() => {
    if (pressed === undefined || was.current === pressed) return
    was.current = pressed
    if (pressed) press(null, [0.3, 0.6])
    else release()
  }, [pressed, press, release])

  const key = (event: React.KeyboardEvent) => event.key === " " || event.key === "Enter"

  return (
    <button
      type="button"
      {...props}
      ref={root}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (event.pointerType !== "mouse" || event.button === 0) press(event)
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event)
        release()
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        release()
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event)
        release()
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (key(event) && !event.repeat) press()
      }}
      onKeyUp={(event) => {
        onKeyUp?.(event)
        if (key(event)) release()
      }}
      onBlur={(event) => {
        onBlur?.(event)
        release()
      }}
      className={cn(
        "relative isolate inline-flex h-10 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        {inks.map((ink) => (
          // The outer element fades; the inner one is the ink, at its own strength.
          <span
            key={ink.id}
            ref={mount(ink)}
            data-motion-track=""
            className="absolute rounded-full"
            style={reduced ? { inset: 0, borderRadius: 0 } : { left: ink.x - ink.r, top: ink.y - ink.r, width: ink.r * 2, height: ink.r * 2 }}
          >
            <span className="absolute inset-0 rounded-[inherit] bg-current opacity-20" />
          </span>
        ))}
      </span>
      {children}
    </button>
  )
}
