"use client"

// designlang effects: Stacking cards.
// Written for the library; no third-party code.
// Cards that pin near the top of whatever scrolls them and pile up. As the
// next card slides over, the one beneath shrinks a little, fades towards the
// page and can lean back, in step with the scrolling. With reduced motion,
// or when a card is too tall to pin whole, it is a plain list.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion } from "./lib/fx"

export type StackingCardsProps = {
  /** Where the first card pins, in pixels from the top of the scrolling area. */
  top?: number
  /** How much of each earlier card stays showing above the next, in pixels. */
  gap?: number
  /** How much a card shrinks for each card on top of it. 0.05 is five per cent. */
  scaleStep?: number
  /** How far a covered card fades towards the page, from 0 to 1. */
  dim?: number
  /** How far a covered card leans back, in degrees. 0 keeps it flat. */
  tilt?: number
  /** Space between cards before they pile up, in pixels. */
  spacing?: number
  /** The colour a covered card fades towards: the colour of the page behind. */
  dimColor?: string
  /** "ol" or "ul" make it a list, with each card a list item. */
  as?: "div" | "ol" | "ul"
  className?: string
  /** The cards. Each child is one card. */
  children?: React.ReactNode
}

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

export function StackingCards({
  top = 24,
  gap = 14,
  scaleStep = 0.05,
  dim = 0.45,
  tilt = 3,
  spacing = 32,
  dimColor = "var(--background)",
  as: Tag = "div",
  className,
  children,
}: StackingCardsProps) {
  const root = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const cards = React.Children.toArray(children)
  const Root = Tag as React.ElementType
  const Item = Tag === "div" ? "div" : "li"

  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const slots = Array.from(el.children) as HTMLElement[]
    const reset = () => {
      for (const slot of slots) {
        slot.style.position = ""
        const face = slot.firstElementChild as HTMLElement | null
        const shade = slot.lastElementChild as HTMLElement | null
        if (face) face.style.transform = ""
        if (shade && shade !== face) shade.style.opacity = "0"
      }
    }
    if (reduced) {
      reset()
      return
    }
    const scroller = scrollParent(el)
    let raf = 0
    const update = () => {
      raf = 0
      const box = scroller ? scroller.getBoundingClientRect() : { top: 0, height: window.innerHeight }
      const room = scroller ? scroller.clientHeight : window.innerHeight
      // A card that cannot be seen whole while pinned would hide its own
      // end, so then nothing pins and the cards scroll past as a list.
      const fits = slots.every((slot, i) => slot.offsetHeight + top + i * gap <= room)
      if (!fits) {
        reset()
        for (const slot of slots) slot.style.position = "relative"
        return
      }
      // How far each card has come over the one before it, from 0 to 1.
      const arrived = slots.map((slot, i) => {
        slot.style.position = ""
        if (i === 0) return 0
        const pinned = top + i * gap
        const travel = Math.max(slots[i - 1].offsetHeight, 1)
        return clamp(1 - (slot.getBoundingClientRect().top - box.top - pinned) / travel)
      })
      slots.forEach((slot, i) => {
        let depth = 0
        for (let j = i + 1; j < slots.length; j++) depth += arrived[j]
        const face = slot.firstElementChild as HTMLElement | null
        const shade = slot.lastElementChild as HTMLElement | null
        if (!face || !shade) return
        const lean = tilt * Math.min(depth, 1)
        face.style.transform = depth > 0.001
          ? `perspective(1200px) rotateX(${-lean}deg) scale(${Math.max(1 - scaleStep * depth, 0.3)})`
          : ""
        shade.style.transform = face.style.transform
        shade.style.opacity = String(clamp(1 - (1 - clamp(dim)) ** depth))
      })
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const target: HTMLElement | Window = scroller || window
    target.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(queue)
    observer?.observe(el)
    for (const slot of slots) observer?.observe(slot)
    update()
    return () => {
      target.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
      observer?.disconnect()
      if (raf) cancelAnimationFrame(raf)
      reset()
    }
  }, [reduced, top, gap, scaleStep, dim, tilt, spacing, cards.length])

  return (
    <Root ref={root} className={cn("relative grid", className)} style={{ rowGap: spacing }}>
      {cards.map((card, i) => (
        <Item key={i} className="relative motion-safe:sticky" style={{ top: top + i * gap }}>
          <div className="origin-top will-change-transform">{card}</div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 origin-top opacity-0"
            style={{ background: dimColor }}
          />
        </Item>
      ))}
    </Root>
  )
}
