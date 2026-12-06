"use client"

// designlang effects: Scroll entrance.
// Written for the library; no third-party code.
// A wrapper that brings its direct children in when it scrolls into view:
// rising, sliding from a side, growing, wiped open or coming into focus,
// one after another if you ask. It watches the nearest scrolling ancestor,
// so it works inside a panel as well as on the page.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion } from "./lib/fx"

const EASINGS = {
  smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
  gentle: "cubic-bezier(0.45, 0, 0.2, 1)",
  spring: "cubic-bezier(0.34, 1.4, 0.64, 1)",
}

export type ScrollEntranceProps = {
  /** How the children arrive. */
  style?: "rise" | "slide-left" | "slide-right" | "scale" | "clip" | "blur"
  /** How far they travel, in pixels. For "blur" it also sets the blur, for "scale" the starting size. */
  distance?: number
  /** Seconds each child takes. */
  duration?: number
  /** Seconds between one direct child starting and the next. 0 brings them in together. */
  stagger?: number
  /** Run only the first time; otherwise it plays again each time it comes back into view. */
  once?: boolean
  /** How much of the wrapper must be in view before it starts, from 0 to 1. */
  amount?: number
  /** The curve of the movement. */
  easing?: keyof typeof EASINGS
  /** The element to render. */
  as?: React.ElementType
  className?: string
  /** Each direct child must be an element; text on its own is not moved. */
  children?: React.ReactNode
}

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): Element | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

function keyframes(style: NonNullable<ScrollEntranceProps["style"]>, distance: number): Keyframe[] {
  switch (style) {
    case "slide-left":
      return [{ opacity: 0, transform: `translateX(${-distance}px)` }, { opacity: 1, transform: "none" }]
    case "slide-right":
      return [{ opacity: 0, transform: `translateX(${distance}px)` }, { opacity: 1, transform: "none" }]
    case "scale":
      return [
        { opacity: 0, transform: `scale(${clamp(1 - distance / 300, 0.5, 1)})` },
        { opacity: 1, transform: "none" },
      ]
    case "clip":
      return [
        { opacity: 1, clipPath: "inset(0 100% 0 0)", transform: `translateX(${-distance / 4}px)` },
        { opacity: 1, clipPath: "inset(0 -2% 0 0)", transform: "none" },
      ]
    case "blur":
      return [
        { opacity: 0, filter: `blur(${Math.max(distance / 3, 2)}px)`, transform: "scale(1.03)" },
        { opacity: 1, filter: "blur(0px)", transform: "none" },
      ]
    default:
      return [{ opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: "none" }]
  }
}

export function ScrollEntrance({
  style = "rise",
  distance = 28,
  duration = 0.7,
  stagger = 0.09,
  once = false,
  amount = 0.25,
  easing = "smooth",
  as: Tag = "div",
  className,
  children,
}: ScrollEntranceProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  // Hidden until it has come into view. Only motion-safe classes hide it, so
  // with reduced motion everything is simply there.
  const [shown, setShown] = React.useState(false)

  React.useEffect(() => {
    const el = ref.current
    if (!el || reduced || typeof IntersectionObserver === "undefined" || typeof el.animate !== "function") {
      setShown(true)
      return
    }
    setShown(false)
    let running: Animation[] = []
    const stop = () => {
      for (const animation of running) animation.cancel()
      running = []
    }
    const play = () => {
      stop()
      const frames = keyframes(style, distance)
      Array.from(el.children).forEach((child, i) => {
        running.push(
          child.animate(frames, {
            duration: Math.max(duration, 0.05) * 1000,
            delay: i * Math.max(stagger, 0) * 1000,
            easing: EASINGS[easing] || EASINGS.smooth,
            fill: "backwards",
          })
        )
      })
      setShown(true)
    }
    let inside = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        // A wrapper taller than the box it scrolls in can never show the
        // asked-for share of itself, so a share of the box counts as well.
        const room = entry.rootBounds ? entry.rootBounds.height : window.innerHeight
        const enough =
          entry.isIntersecting &&
          (entry.intersectionRatio >= amount - 0.01 || entry.intersectionRect.height >= room * amount)
        if (enough && !inside) {
          inside = true
          play()
          if (once) observer.disconnect()
        } else if (!entry.isIntersecting && inside) {
          inside = false
          stop()
          setShown(false)
        }
      },
      { root: scrollParent(el), threshold: [0, clamp(amount, 0, 1) / 2, clamp(amount, 0, 1), 1] }
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      stop()
    }
  }, [reduced, style, distance, duration, stagger, once, amount, easing])

  return (
    <Tag ref={ref} className={cn(!shown && "motion-safe:*:opacity-0", className)}>
      {children}
    </Tag>
  )
}
