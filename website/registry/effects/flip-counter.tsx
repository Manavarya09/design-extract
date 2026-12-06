"use client"

// designlang effects: Flip counter.
// Written for the library; no third-party code.
// A number on cards that flip like a mechanical counter. When a digit
// changes, the top half of the old one folds down over the new one. Only the
// digits that changed flip, and the flips run from right to left. It shows a
// value you set, a countdown, or the time of day.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useReducedMotion } from "./lib/fx"

export type FlipCounterProps = {
  /** What it shows: a number you set, seconds counting down, or the time. */
  mode?: "value" | "countdown" | "clock"
  /** The number shown in value mode. Whole and not negative. */
  value?: number
  /** Where the countdown starts, in seconds. */
  seconds?: number
  /** Height of a digit, in pixels. It shrinks to fit a narrow container. */
  size?: number
  /** Seconds one flip takes. */
  duration?: number
  /** The fewest digits shown in value mode; shorter numbers get leading zeros. */
  minDigits?: number
  /** Commas between thousands in value mode, colons between the parts of a time. */
  separators?: boolean
  /** The words under hours, minutes and seconds. */
  labels?: boolean
  /** Swap card and digit colours: text-coloured cards with page-coloured digits. */
  inverted?: boolean
  /** In value mode, count up unaided, a little at a time. */
  autoplay?: boolean
  /** Colour of the light a card gives off as its new digit lands. Any CSS colour. */
  glow?: string
  /** Read new values out to screen readers in value mode. */
  announce?: boolean
  /** What the counter is, for screen readers. */
  label?: string
  /** Called once when the countdown reaches zero. */
  onDone?: () => void
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const DIGIT_W = 0.7
const GAP = 0.07
const SEPARATOR_W = 0.34
const GROUP_GAP = 0.2

const two = (n: number) => String(n).padStart(2, "0")
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

// One half of a card: the top or the bottom of a character, cut at the middle.
const Half = React.forwardRef<HTMLSpanElement, { char: string; part: "top" | "bottom"; fill: string; shade?: string }>(
  function Half({ char, part, fill, shade }, ref) {
    const top = part === "top"
    return (
      <span
        ref={ref}
        className={cn(
          "absolute inset-x-0 block h-1/2 overflow-hidden [backface-visibility:hidden]",
          top ? "top-0 origin-bottom rounded-t-[0.1em]" : "bottom-0 origin-top rounded-b-[0.1em]"
        )}
        style={{ background: fill }}
      >
        <span className={cn("absolute inset-x-0 grid h-[200%] place-items-center text-[0.9em]", top ? "top-0" : "bottom-0")}>
          {char}
        </span>
        {shade ? <span data-shade="" className="absolute inset-0 opacity-0" style={{ background: shade }} /> : null}
      </span>
    )
  }
)

function Digit({ char, delay, duration, reduced, inverted, glow }: { char: string; delay: number; duration: number; reduced: boolean; inverted: boolean; glow: string }) {
  const root = React.useRef<HTMLSpanElement>(null)
  // `from` is the character the card last settled on.
  const [from, setFrom] = React.useState(char)
  const aim = React.useRef(char)
  const card = inverted ? "var(--foreground)" : "var(--card)"
  const ink = inverted ? "var(--background)" : "var(--foreground)"
  const rest = `0 0 0 1px color-mix(in oklab, ${ink} 16%, ${card}), 0 0.2em 0.5em -0.14em color-mix(in oklab, var(--primary) 70%, transparent)`
  const light = React.useRef<Animation | null>(null)
  React.useEffect(() => () => light.current?.cancel(), [])
  const upper = React.useRef<HTMLSpanElement>(null)
  const lower = React.useRef<HTMLSpanElement>(null)
  const still = reduced || duration <= 0
  const flipping = !still && char !== from

  useIsoEffect(() => {
    if (char === from) {
      aim.current = char
      return
    }
    if (still) {
      aim.current = char
      setFrom(char)
      return
    }
    // A change part-way through a flip: settle on where that flip was going.
    if (aim.current !== from && aim.current !== char) {
      setFrom(aim.current)
      return
    }
    aim.current = char
    const a = upper.current
    const b = lower.current
    if (!a || !b || typeof a.animate !== "function") {
      setFrom(char)
      return
    }
    const half = (duration * 1000) / 2
    const view = "perspective(3.2em)"
    const made = [
      a.animate([{ transform: `${view} rotateX(0deg)` }, { transform: `${view} rotateX(-90deg)` }], {
        duration: half,
        delay,
        easing: "cubic-bezier(0.45, 0, 0.9, 0.55)",
        fill: "both",
      }),
      b.animate(
        [
          { transform: `${view} rotateX(90deg)` },
          { transform: `${view} rotateX(-7deg)`, offset: 0.72 },
          { transform: `${view} rotateX(0deg)` },
        ],
        { duration: half * 1.15, delay: delay + half, easing: "cubic-bezier(0.2, 0.6, 0.35, 1)", fill: "both" }
      ),
    ]
    const shadeA = a.querySelector("[data-shade]")
    const shadeB = b.querySelector("[data-shade]")
    if (shadeA) made.push(shadeA.animate([{ opacity: 0 }, { opacity: 1 }], { duration: half, delay, easing: "ease-in", fill: "both" }))
    if (shadeB) made.push(shadeB.animate([{ opacity: 1 }, { opacity: 0 }], { duration: half, delay: delay + half, easing: "ease-out", fill: "both" }))
    made[1].onfinish = () => setFrom(char)
    // The card lights up as the new digit lands, then cools.
    if (root.current) {
      light.current?.cancel()
      light.current = (
        root.current.animate(
          [
            { boxShadow: `0 0 0 1px ${glow}, 0 0 0.55em 0 color-mix(in oklab, ${glow} 55%, transparent)` },
            { boxShadow: rest },
          ],
          { duration: 1100, delay: delay + half * 1.6, easing: "ease-out" }
        )
      )
    }
    return () => {
      for (const animation of made) {
        animation.onfinish = null
        animation.cancel()
      }
    }
  }, [char, from, still, duration, delay, glow, rest])
  const upperFill = `color-mix(in oklab, ${ink} 7%, ${card})`
  const shade = `color-mix(in oklab, ${ink} 26%, transparent)`
  const shownNew = still ? char : flipping ? char : from

  return (
    <span
      ref={root}
      className="relative inline-block shrink-0 rounded-[0.1em] font-semibold tabular-nums"
      style={{
        width: `${DIGIT_W}em`,
        height: "1.2em",
        lineHeight: 1,
        color: ink,
        background: card,
        boxShadow: rest,
      }}
    >
      <Half char={shownNew} part="top" fill={upperFill} />
      <Half char={still ? char : from} part="bottom" fill={card} />
      {flipping ? <Half ref={upper} char={from} part="top" fill={upperFill} shade={shade} /> : null}
      {flipping ? <Half ref={lower} char={char} part="bottom" fill={card} shade={shade} /> : null}
      <span
        className="absolute inset-x-0 top-1/2 block h-px -translate-y-1/2"
        style={{ background: `color-mix(in oklab, ${ink} 30%, ${card})` }}
      />
    </span>
  )
}

type Group = { digits: string; label?: string }

export function FlipCounter({
  mode = "value",
  value = 1284,
  seconds = 600,
  size = 72,
  duration = 0.6,
  minDigits = 4,
  separators = true,
  labels = true,
  inverted = false,
  autoplay = false,
  glow = "var(--ring)",
  announce = false,
  label = "Counter",
  onDone,
  className,
}: FlipCounterProps) {
  const reduced = useReducedMotion()
  const done = React.useRef(onDone)
  done.current = onDone

  // The ticking modes start from a fixed value, the same on the server and in
  // the browser, and read the real time only once mounted.
  const [tick, setTick] = React.useState<{ key: string; n: number } | null>(null)
  const key = `${mode}:${seconds}`
  React.useEffect(() => {
    if (mode === "value") return
    const began = Date.now()
    const read = () => {
      if (mode === "clock") {
        const d = new Date()
        return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()
      }
      return Math.max(0, Math.round(seconds) - Math.floor((Date.now() - began) / 1000))
    }
    const store = (n: number) => setTick((old) => (old && old.key === key && old.n === n ? old : { key, n }))
    store(read())
    const timer = window.setInterval(() => {
      const n = read()
      store(n)
      if (mode === "countdown" && n <= 0) {
        window.clearInterval(timer)
        done.current?.()
      }
    }, 250)
    return () => window.clearInterval(timer)
  }, [mode, seconds, key])

  // Counting up unaided: a booking or two at a time, now and then a batch.
  const [extra, setExtra] = React.useState(0)
  React.useEffect(() => {
    if (!autoplay || reduced || mode !== "value") return
    const steps = [1, 1, 12, 1, 3, 1, 37, 2]
    let at = 0
    const timer = window.setInterval(() => setExtra((n) => n + steps[at++ % steps.length]), Math.max(duration, 0.2) * 1000 + 1000)
    return () => window.clearInterval(timer)
  }, [autoplay, reduced, mode, duration])

  let groups: Group[]
  let text: string
  if (mode === "value") {
    const whole = Math.max(0, Math.round(Number.isFinite(value) ? value : 0) + extra)
    const digits = String(whole).padStart(Math.max(1, Math.min(Math.round(minDigits), 12)), "0")
    groups = []
    if (separators) for (let end = digits.length; end > 0; end -= 3) groups.unshift({ digits: digits.slice(Math.max(0, end - 3), end) })
    else groups.push({ digits })
    text = whole.toLocaleString("en-US")
  } else {
    const start = mode === "clock" ? 0 : Math.max(0, Math.round(seconds))
    const n = tick && tick.key === key ? tick.n : start
    const h = Math.floor(n / 3600)
    const m = Math.floor((n % 3600) / 60)
    const s = n % 60
    const withHours = mode === "clock" || seconds >= 3600
    groups = [
      ...(withHours ? [{ digits: two(h), label: "Hours" }] : []),
      { digits: two(m), label: "Minutes" },
      { digits: two(s), label: "Seconds" },
    ]
    text =
      mode === "clock"
        ? `${two(h)}:${two(m)}:${two(s)}`
        : `${withHours ? `${plural(h, "hour")}, ` : ""}${plural(m, "minute")}, ${plural(s, "second")} left`
  }

  const count = groups.reduce((sum, g) => sum + g.digits.length, 0)
  const between = separators ? SEPARATOR_W : GROUP_GAP
  const widthEm = count * DIGIT_W + (count - groups.length) * GAP + (groups.length - 1) * between + 0.12
  const ticking = mode !== "value"
  const showLabels = ticking && labels
  const ink = "var(--foreground)"
  let place = count

  return (
    <div
      role={ticking ? "timer" : "group"}
      aria-label={label}
      aria-live={ticking ? "off" : undefined}
      className={cn("w-full min-w-0 [container-type:inline-size]", className)}
    >
      <span className="sr-only" aria-live={!ticking && announce ? "polite" : undefined} aria-atomic="true">
        {text}
      </span>
      <div
        aria-hidden="true"
        className="flex items-start justify-center select-none"
        style={{ fontSize: `min(${Math.max(size, 12)}px, ${(100 / widthEm).toFixed(3)}cqw)` }}
      >
        {groups.map((group, g) => (
          <React.Fragment key={groups.length - g}>
            {g > 0 ? (
              <span
                className="flex shrink-0 items-center justify-center"
                style={{ width: `${between}em`, height: "1.2em", color: ink }}
              >
                {!separators ? null : ticking ? (
                  <span className="grid gap-[0.2em]">
                    <span className="block size-[0.11em] rounded-full bg-current opacity-60" />
                    <span className="block size-[0.11em] rounded-full bg-current opacity-60" />
                  </span>
                ) : (
                  <span className="mt-[1em] block h-[0.17em] w-[0.07em] origin-top rotate-[16deg] rounded-full bg-current opacity-50" />
                )}
              </span>
            ) : null}
            <span className="flex shrink-0 flex-col items-center">
              <span className="flex" style={{ gap: `${GAP}em` }}>
                {Array.from(group.digits).map((char, i) => {
                  place -= 1
                  return (
                    <Digit
                      key={group.digits.length - i}
                      char={char}
                      delay={place * 70}
                      duration={duration}
                      reduced={reduced}
                      inverted={inverted}
                      glow={glow}
                    />
                  )
                })}
              </span>
              {showLabels ? (
                <span className="mt-[0.9em] text-[max(0.16em,11px)] leading-none text-muted-foreground">{group.label}</span>
              ) : null}
            </span>
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}
