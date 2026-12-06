"use client"

// designlang effects: Worked answer board.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A short piece of working written out one step at a time, the way a tutor
// builds it on a board: a line is written, a brace is drawn under it and
// labelled, the wrong figure is boxed and struck through, the right one is
// boxed and lit, and a note finishes it. A glowing nib leads each stroke.
// Then it holds, clears and starts again.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, prefersReducedMotion, useFrame, useReducedMotion } from "./lib/fx"

export type BoardStep = {
  /** line: a main line. note: a small aside. brace: a brace under the step before, with this text beneath it. struck: boxed, then crossed out. boxed: boxed and lit. */
  kind: "line" | "note" | "brace" | "struck" | "boxed"
  text: string
}

const DEFAULT_STEPS: BoardStep[] = [
  { kind: "line", text: "40 visits × 12% missed" },
  { kind: "brace", text: "about 5 empty slots a day" },
  { kind: "struck", text: "5 empty slots" },
  { kind: "boxed", text: "1 empty slot" },
  { kind: "note", text: "with a reminder the day before" },
]

export type WorkedAnswerBoardProps = {
  /** The working, in the order it is written. */
  steps?: BoardStep[]
  /** How fast it is written. 1 is an unhurried hand. */
  speed?: number
  /** Seconds the finished board stays before it clears. */
  hold?: number
  /** Clear and write it again, for as long as it is on screen. */
  loop?: boolean
  /** Show the glowing nib that leads each stroke. */
  nib?: boolean
  /** Size of the writing: 1 suits a section, 2 a hero. */
  size?: number
  /** Colour of the brace and the crossing-out. Any CSS colour. */
  color?: string
  /** Colour of the lit box and the nib. */
  accentColor?: string
  className?: string
}

// How long each step takes to write, in seconds at speed 1.
const lasts = (step: BoardStep) => clamp(step.text.length * 0.038, 0.4, 1.2) + (step.kind === "brace" || step.kind === "struck" ? 0.45 : 0)
const GAP = 0.22
const FADE = 0.45

export function WorkedAnswerBoard({
  steps = DEFAULT_STEPS,
  speed = 1,
  hold = 2.4,
  loop = true,
  nib = true,
  size = 1,
  color = "var(--primary)",
  accentColor = "var(--ring)",
  className,
}: WorkedAnswerBoardProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const pen = React.useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const [done, setDone] = React.useState(false)
  const origin = React.useRef<number | null>(null)

  const plan = React.useMemo(() => {
    let at = 0.3
    const starts = steps.map((step) => {
      const start = at
      at += lasts(step) + GAP
      return start
    })
    return { starts, end: at }
  }, [steps])

  // Put the board at one moment: every step wiped or drawn as far as it has got.
  const show = React.useCallback(
    (now: number) => {
      const el = root.current
      if (!el) return
      const box = el.getBoundingClientRect()
      let tip: { x: number; y: number } | null = null
      el.querySelectorAll<HTMLElement>("[data-step]").forEach((node, i) => {
        const step = steps[i]
        if (!step) return
        const p = clamp((now - plan.starts[i]) / lasts(step))
        // Two-part steps: the brace is drawn then labelled; the wrong figure is written then struck.
        const first = step.kind === "brace" ? clamp(p / 0.45) : step.kind === "struck" ? clamp(p / 0.62) : p
        const second = step.kind === "brace" ? clamp((p - 0.45) / 0.55) : step.kind === "struck" ? clamp((p - 0.62) / 0.38) : p
        const wipe = node.querySelector<HTMLElement>("[data-wipe]")
        const draw = node.querySelector<SVGElement>("[data-draw]")
        const strike = node.querySelector<HTMLElement>("[data-strike]")
        const lit = node.querySelector<HTMLElement>("[data-lit]")
        const written = step.kind === "brace" ? second : first
        const cut = (share: number) => (share >= 1 ? "" : `inset(-12px ${((1 - share) * 100).toFixed(2)}% -12px -12px)`)
        if (wipe) {
          wipe.style.clipPath = cut(written)
          wipe.style.visibility = written > 0 ? "" : "hidden"
        }
        if (draw) {
          draw.style.clipPath = cut(first)
          draw.style.visibility = first > 0 ? "" : "hidden"
        }
        if (strike) {
          strike.style.transform = `rotate(-4deg) scaleX(${second.toFixed(3)})`
          strike.style.opacity = second > 0 ? "1" : "0"
        }
        if (lit) lit.style.opacity = clamp((p - 0.8) / 0.2).toFixed(3)
        if (p > 0 && p < 1) {
          const lead = step.kind === "brace" && first < 1 ? draw : step.kind === "struck" && first >= 1 ? strike?.parentElement : wipe
          const share = step.kind === "brace" && first < 1 ? first : step.kind === "struck" && first >= 1 ? second : written
          const r = lead?.getBoundingClientRect()
          if (r) tip = { x: r.left - box.left + r.width * share, y: r.top - box.top + r.height * (step.kind === "brace" && first < 1 ? 0.6 : 0.55) }
        }
      })
      const dot = pen.current
      if (dot) {
        const point = tip as { x: number; y: number } | null
        dot.style.opacity = point ? "1" : "0"
        if (point) dot.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`
      }
    },
    [steps, plan]
  )

  // Start blank before the first paint, unless motion is reduced.
  React.useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    origin.current = null
    setDone(false)
    show(0)
    const el = root.current
    return () => {
      // Back to the finished board, as the server sent it.
      el?.querySelectorAll<HTMLElement | SVGElement>("[data-wipe], [data-draw]").forEach((n) => {
        n.style.clipPath = ""
        n.style.visibility = ""
      })
      el?.querySelectorAll<HTMLElement>("[data-strike]").forEach((n) => {
        n.style.transform = "rotate(-4deg) scaleX(1)"
        n.style.opacity = "1"
      })
      el?.querySelectorAll<HTMLElement>("[data-lit]").forEach((n) => (n.style.opacity = "1"))
      if (el) el.style.opacity = ""
    }
  }, [show, reduced])

  useFrame(
    root,
    (time) => {
      const el = root.current
      if (!el) return
      if (origin.current === null) origin.current = time
      const now = (time - origin.current) * Math.max(speed, 0.05)
      const full = plan.end + Math.max(hold, 0) * Math.max(speed, 0.05)
      if (now >= full + FADE) {
        if (loop) {
          origin.current = time
          el.style.opacity = "1"
          show(0)
        } else {
          el.style.opacity = "1"
          show(plan.end)
          setDone(true)
        }
        return
      }
      el.style.opacity = loop && now > full ? (1 - (now - full) / FADE).toFixed(3) : "1"
      show(now)
    },
    !reduced && !done
  )

  const em = (value: number) => `clamp(${(value * 0.5).toFixed(3)}rem, ${(value * size * 4.4).toFixed(2)}cqw, ${(value * size).toFixed(3)}rem)`
  const boxed = "relative inline-block rounded-[0.35em] border-2 px-[0.6em] py-[0.25em]"

  return (
    <div className={cn("@container w-full", className)}>
      <div ref={root} className="relative mx-auto grid w-fit max-w-full justify-items-center gap-[clamp(0.6rem,2.4cqw,1.25rem)] text-center font-pack-display tracking-display text-foreground">
        {steps.map((step, i) => (
          <div key={i} data-step className={cn("max-w-full", step.kind === "brace" && "w-full")}>
            {step.kind === "line" ? (
              <p data-wipe className="text-balance leading-[1.05]" style={{ fontSize: em(2.6) }}>
                {step.text}
              </p>
            ) : step.kind === "note" ? (
              <p data-wipe className="font-sans tracking-normal text-muted-foreground" style={{ fontSize: em(1.05) }}>
                {step.text}
              </p>
            ) : step.kind === "brace" ? (
              <div className="grid gap-[0.4em]" style={{ fontSize: em(1.25) }}>
                <svg data-draw viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" className="h-[0.9em] w-full overflow-visible" style={{ filter: `drop-shadow(0 0 6px color-mix(in oklab, ${color} 80%, transparent))` }}>
                  <path
                    d="M1,1 C1,5.500 3.500,5.500 7,5.500 L44,5.500 C48,5.500 50,7 50,9.500 C50,7 52,5.500 56,5.500 L93,5.500 C96.500,5.500 99,5.500 99,1"
                    fill="none"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    style={{ stroke: `color-mix(in oklab, ${color} 78%, var(--foreground))` }}
                  />
                </svg>
                <p data-wipe className="mx-auto w-fit font-sans tracking-normal">
                  {step.text}
                </p>
              </div>
            ) : step.kind === "struck" ? (
              <del data-wipe className={cn(boxed, "border-input text-muted-foreground no-underline")} style={{ fontSize: em(1.7) }}>
                {step.text}
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-[-0.2em] top-[58%] block h-0">
                  <span
                    data-strike
                    className="block h-[0.14em] origin-left rounded-full"
                    style={{ background: `color-mix(in oklab, ${color} 78%, var(--foreground))`, boxShadow: `0 0 14px color-mix(in oklab, ${color} 80%, transparent)`, transform: "rotate(-4deg) scaleX(1)" }}
                  />
                </span>
              </del>
            ) : (
              <p data-wipe className={cn(boxed)} style={{ fontSize: em(2.1), borderColor: `color-mix(in oklab, ${accentColor} 80%, var(--foreground))` }}>
                <span
                  data-lit
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[inherit]"
                  style={{ background: `color-mix(in oklab, ${accentColor} 14%, transparent)`, boxShadow: `0 0 0 1px color-mix(in oklab, ${accentColor} 60%, transparent), 0 0 46px -4px color-mix(in oklab, ${accentColor} 70%, transparent)` }}
                />
                <span className="relative">{step.text}</span>
              </p>
            )}
          </div>
        ))}
        {nib && !reduced ? (
          <span ref={pen} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 block size-0 opacity-0">
            <span
              className="absolute -left-[5px] -top-[5px] block size-[10px] rounded-full"
              style={{ background: accentColor, boxShadow: `0 0 0 4px color-mix(in oklab, ${accentColor} 25%, transparent), 0 0 22px 6px color-mix(in oklab, ${accentColor} 60%, transparent)` }}
            />
          </span>
        ) : null}
      </div>
    </div>
  )
}
