"use client"

// designlang motion: Direction-aware panel.
// Written for the library; no third-party code.
// A panel whose content changes with a short slide that follows the way the
// person moved: go to a later day and the new content comes in from the
// right while the old leaves to the left; go to an earlier one and they swap
// sides. The direction is worked out by comparing the new position with the
// old one, so the caller only says where it is now. It is CSS transitions on
// translate and opacity, with @starting-style for the arrival: change your
// mind mid-flight and both panels turn round from where they are. With
// reduced motion nothing slides and the content changes with a short fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, useReducedMotion } from "./lib/motion"

export type DirectionPanelProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Where the person is now, as a number that grows in the forward direction: a day, a page, a step. */
  index: number
  /** The content for that position. */
  children: React.ReactNode
  /** Milliseconds the new content takes to arrive. */
  duration?: number
  /** Milliseconds the old content takes to leave. Keep it under the arrival. */
  exitDuration?: number
  /** Pixels the content travels. 20 to 40 shows the direction without becoming a carousel. */
  distance?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function DirectionPanel({ index, children, duration = 250, exitDuration = 170, distance = 30, easing = "cubic-bezier(0, 0, 0, 1)", className, ...rest }: DirectionPanelProps) {
  const reduced = useReducedMotion()
  // The content shown now and, for a moment, what it replaced. The order
  // never changes, so content that comes back while it is still leaving is
  // the same element and turns round from where it is.
  const [layers, setLayers] = React.useState<{ key: number; from: number }[]>([{ key: index, from: 0 }])
  const [last, setLast] = React.useState(index)
  if (last !== index) {
    setLast(index)
    if (!layers.some((l) => l.key === index)) setLayers([...layers, { key: index, from: Math.sign(index - last) }])
  }
  const kept = React.useRef(new Map<number, React.ReactNode>())
  useIsoEffect(() => {
    kept.current.set(index, children)
  })
  React.useEffect(() => {
    if (layers.length < 2) return
    return after(Math.max(duration, exitDuration) + 80, () => {
      setLayers((list) => list.filter((l) => l.key === index))
      for (const key of [...kept.current.keys()]) if (key !== index) kept.current.delete(key)
    })
  }, [layers.length, index, duration, exitDuration])

  const travel = reduced ? 0 : distance
  const into = reduced ? Math.min(duration, 120) : duration
  const out = reduced ? Math.min(exitDuration, 80) : exitDuration
  return (
    <div {...rest} className={cn("relative", className)}>
      {layers.map((layer) => {
        // Earlier positions wait on the left, later ones on the right.
        const side = Math.sign(layer.key - index)
        const on = side === 0
        return (
          <div
            key={layer.key}
            inert={!on}
            aria-hidden={on ? undefined : true}
            style={{ "--dp-at": `${side * travel}px`, "--dp-from": `${layer.from * travel}px`, "--dp-time": `${on ? into : out}ms`, "--dp-ease": easing } as React.CSSProperties}
            className={cn(
              "translate-x-(--dp-at) transition-[translate,opacity] duration-(--dp-time) ease-(--dp-ease)",
              on ? "relative opacity-100" : "pointer-events-none absolute inset-x-0 top-0 opacity-0",
              layer.from !== 0 && "starting:translate-x-(--dp-from) starting:opacity-0"
            )}
          >
            {on ? children : kept.current.get(layer.key)}
          </div>
        )
      })}
    </div>
  )
}
