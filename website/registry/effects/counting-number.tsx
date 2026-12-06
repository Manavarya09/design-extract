"use client"

// designlang effects: Counting number.
// Written for the library; no third-party code.
// A figure that runs up or down to its value when it comes on screen and
// slows into the final number. Digits keep equal widths and the room for the
// finished figure is held from the start, so nothing beside it shifts. The
// digits glow while they run and keep a faint halo once they have settled.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, prefersReducedMotion, useFrame, useInView, useReducedMotion } from "./lib/fx"

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// How the count spends its time. All of them end exactly on the value.
const EASINGS = {
  /** Most of the way quickly, then a long slow finish. */
  settle: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  /** A gentler slowing, spread over the whole run. */
  glide: (t: number) => 1 - Math.pow(1 - t, 3),
  /** Runs a little past the value and comes back to it. */
  overshoot: (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2),
  /** The same pace throughout. */
  steady: (t: number) => t,
}

export type CountingNumberProps = {
  /** The figure it ends on. */
  value?: number
  /** The figure it starts from. Higher than `value` counts down. */
  from?: number
  /** Seconds the count takes. */
  duration?: number
  /** Digits after the decimal point. */
  decimals?: number
  /** Text before the figure, such as a currency sign. */
  prefix?: string
  /** Text after the figure, such as a percent sign. */
  suffix?: string
  /** How it slows into the final figure. */
  easing?: keyof typeof EASINGS
  /** The colour of the glow around the digits. Any CSS colour. */
  glow?: string
  /** Seconds the final figure stays before the count runs again. 0 runs it once. */
  repeat?: number
  /** Group thousands with the locale's separator. */
  separator?: boolean
  /** The locale the figure is written in. Fixed, so server and browser agree. */
  locale?: string
  /** The element to render. */
  as?: React.ElementType
  className?: string
}

export function CountingNumber({
  value = 1204,
  from = 0,
  duration = 1.8,
  decimals = 0,
  prefix = "",
  suffix = "",
  easing = "settle",
  glow = "var(--primary)",
  repeat = 0,
  separator = true,
  locale = "en-US",
  as: Tag = "span",
  className,
}: CountingNumberProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const digits = React.useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.5 })
  const visible = useInView(ref)
  const [round, setRound] = React.useState(0)
  // The halo: wide and strong while the digits run (heat 1), faint at rest (heat 0).
  const halo = (heat: number) =>
    `0 0 ${(0.22 + heat * 0.4).toFixed(3)}em color-mix(in oklab, ${glow} ${Math.round(34 + heat * 46)}%, transparent)`
  const places = clamp(Math.round(decimals), 0, 6)
  const format = React.useMemo(() => {
    const formatter = new Intl.NumberFormat(locale, {
      minimumFractionDigits: places,
      maximumFractionDigits: places,
      useGrouping: separator,
    })
    return (n: number) => `${prefix}${formatter.format(n)}${suffix}`
  }, [locale, places, separator, prefix, suffix])

  // The figure on screen; null means the final one, which is what the server sends.
  const [shown, setShown] = React.useState<number | null>(null)
  const [playing, setPlaying] = React.useState(false)
  const run = React.useRef({ from, to: value, start: -1, now: from, setup: "" })

  // Before the first paint, step back to the starting figure.
  useIsoEffect(() => {
    if (!prefersReducedMotion()) setShown(from)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  React.useEffect(() => {
    if (reduced || !inView) return
    // A new value alone carries on from the figure on screen; anything else starts over.
    const setup = `${from}/${duration}/${easing}/${round}`
    const carryOn = run.current.setup === setup
    run.current = { from: carryOn ? run.current.now : from, to: value, start: -1, now: run.current.now, setup }
    setPlaying(true)
  }, [reduced, inView, value, from, duration, easing, round])

  // Run again after a rest, while it is on screen.
  React.useEffect(() => {
    if (reduced || playing || !visible || !inView || repeat <= 0) return
    const timer = window.setTimeout(() => setRound((n) => n + 1), repeat * 1000)
    return () => window.clearTimeout(timer)
  }, [reduced, playing, visible, inView, repeat, round])

  useFrame(
    ref,
    (time) => {
      const state = run.current
      if (state.start < 0) state.start = time
      const t = clamp((time - state.start) / Math.max(duration, 0.05))
      const ease = EASINGS[easing] || EASINGS.settle
      const scale = Math.pow(10, places)
      state.now = t >= 1 ? state.to : Math.round(lerp(state.from, state.to, ease(t)) * scale) / scale
      setShown(state.now)
      if (digits.current) digits.current.style.textShadow = halo(Math.pow(1 - t, 0.7))
      if (t >= 1) setPlaying(false)
    },
    playing && !reduced
  )

  const final = format(value)
  const cell = "col-start-1 row-start-1 whitespace-nowrap"
  return (
    <Tag ref={ref} className={cn("inline-grid tabular-nums", className)}>
      <span className="sr-only">{final}</span>
      {/* The widest it will be, unseen, so the figure never changes the layout. */}
      <span aria-hidden="true" className={cn(cell, "invisible")}>
        {final}
      </span>
      <span aria-hidden="true" className={cn(cell, "invisible")}>
        {format(from)}
      </span>
      <span ref={digits} aria-hidden="true" className={cell} style={{ textShadow: halo(0) }}>
        {reduced || shown === null ? final : format(shown)}
      </span>
    </Tag>
  )
}
