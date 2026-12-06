"use client"

// designlang motion: Shared axis.
// Written for the library; no third-party code.
// The steps of one flow, each a short slide along the same axis: going
// forward the old step leaves to the left as the new one comes in from the
// right, and going back they swap sides. The two are never read together:
// the old step fades out in the first third and the new one fades in over
// the rest (a fade through), while both keep sliding. It is CSS transitions
// on translate and opacity, with @starting-style for the arrival, so going
// back mid-flight turns both steps round from where they are. With reduced
// motion nothing slides: the old step fades out and the new one fades in.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, useReducedMotion } from "./lib/motion"

export type SharedAxisProps = {
  /** The step shown now, counted from 0. A larger number than before is forward. */
  step: number
  /** The content of the step shown now. */
  children: React.ReactNode
  /** Milliseconds for the whole change. */
  duration?: number
  /** Pixels each step travels. */
  distance?: number
  /** The curve of the slide, as CSS. */
  easing?: string
  /** x for steps side by side; y for moving up and down a level. */
  axis?: "x" | "y"
  /** The name of the changing region for screen readers. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function SharedAxis({ step, children, duration = 300, distance = 30, easing = "cubic-bezier(0.2, 0, 0, 1)", axis = "x", label, className }: SharedAxisProps) {
  const reduced = useReducedMotion()
  // The step shown now and, for a moment, the ones it replaced. The order
  // never changes, so a step that comes back while it is still leaving is the
  // same element and turns round from where it is.
  const [layers, setLayers] = React.useState<{ key: number; from: number }[]>([{ key: step, from: 0 }])
  const [last, setLast] = React.useState(step)
  if (last !== step) {
    setLast(step)
    if (!layers.some((l) => l.key === step)) setLayers([...layers, { key: step, from: Math.sign(step - last) }])
  }
  const kept = React.useRef(new Map<number, React.ReactNode>())
  useIsoEffect(() => {
    kept.current.set(step, children)
  })
  React.useEffect(() => {
    if (layers.length < 2) return
    return after(duration + 80, () => {
      setLayers((list) => list.filter((l) => l.key === step))
      for (const key of [...kept.current.keys()]) if (key !== step) kept.current.delete(key)
    })
  }, [layers.length, step, duration])

  const travel = reduced ? 0 : distance
  const out = reduced ? Math.min(duration * 0.3, 60) : duration * 0.3
  const into = reduced ? Math.min(duration * 0.7, 120) : duration * 0.7
  const at = (side: number) => (axis === "x" ? `${side * travel}px 0px` : `0px ${side * travel}px`)
  return (
    <div role="group" aria-label={label} aria-live="polite" className={cn("relative", className)}>
      {layers.map((layer) => {
        const side = Math.sign(layer.key - step)
        const on = side === 0
        return (
          <div
            key={layer.key}
            inert={!on}
            aria-hidden={on ? undefined : true}
            style={
              {
                "--sa-at": at(side),
                "--sa-from": at(layer.from),
                "--sa-slide": `${duration}ms ${easing}`,
                // Leaving: gone in the first third, on an accelerating curve. Arriving: waits for that, then decelerates in.
                "--sa-fade": on ? `${into}ms cubic-bezier(0, 0, 0, 1) ${out}ms` : `${out}ms cubic-bezier(0.3, 0, 1, 1)`,
              } as React.CSSProperties
            }
            className={cn(
              "[transition:translate_var(--sa-slide),opacity_var(--sa-fade)] [translate:var(--sa-at)]",
              on ? "relative opacity-100" : "pointer-events-none absolute inset-x-0 top-0 opacity-0",
              layer.from !== 0 && "starting:opacity-0 starting:[translate:var(--sa-from)]"
            )}
          >
            {on ? children : kept.current.get(layer.key)}
          </div>
        )
      })}
    </div>
  )
}
