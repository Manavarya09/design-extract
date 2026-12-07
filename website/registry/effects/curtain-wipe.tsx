"use client"

// designlang effects: Curtain wipe.
// Written for the library; no third-party code.
// A change of view inside one box. A coloured sheet sweeps across with a
// curved, liquid leading edge, holds for a beat with the next view's title
// set large on it, then carries on out the far side behind a second curve,
// uncovering the new view, whose content rises into place. The sheet can be
// one curve, a stack of staggered bands in tints between the two accents, or
// a diagonal. Controlled (`active`, `onChange`) or left to its own buttons.
// With reduced motion the views swap at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, onThemeChange, readColor, useFrame, useReducedMotion } from "./lib/fx"

export type CurtainView = {
  /** Shown large on the sheet while it covers the box, and read out when the view arrives. */
  title: string
  /** The view. Mark the parts that should rise in one after another with `data-rise`. */
  content: React.ReactNode
}

export type CurtainWipeProps = {
  /** The views to move between. */
  views?: CurtainView[]
  /** The view to show, counted from 0. Set it to control the component yourself. */
  active?: number
  /** The view shown first when `active` is not set. */
  defaultActive?: number
  /** Called with the new index when a view is asked for. */
  onChange?: (index: number) => void
  /** Seconds the sheet takes to cover the box, and again to leave it. */
  duration?: number
  /** Seconds the sheet stays over the box with the title on it. */
  hold?: number
  /** Colour of the sheet. Any CSS colour. */
  color?: string
  /** Colour of the title on the sheet. "auto" picks whichever theme ink reads best on it. */
  ink?: string
  /** Shape of the sheet: one curved edge, staggered bands, or a diagonal. */
  style?: "curve" | "bands" | "diagonal"
  /** The way the sheet travels. */
  direction?: "up" | "down" | "left" | "right"
  /** Show the previous and next buttons and the count under the box. */
  controls?: boolean
  /** Seconds between changes when it runs by itself; 0 for never. It stops for good once touched. */
  autoplay?: number
  className?: string
}

const TURN = { up: undefined, down: "rotate(180 50 50)", right: "rotate(90 50 50)", left: "rotate(-90 50 50)" }
const INKS = ["var(--primary-foreground)", "var(--foreground)", "var(--background)"]

const inOut = (t: number) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2)
const settle = (t: number) => 1 - Math.pow(1 - t, 3)
const two = (n: number) => String(n).padStart(2, "0")

// The sheet in a 100 by 100 box, travelling upwards. `lead` is how far its
// front edge has come and `trail` how far its back edge has, from 0 to 1.
function sheet(kind: string, lead: number, trail: number) {
  if (lead <= 0 || trail >= 1) return ""
  const n = (value: number) => value.toFixed(2)
  if (kind === "diagonal") {
    const slant = 26
    const front = 100 + slant - lead * (100 + 2 * slant)
    const back = 100 + slant - trail * (100 + 2 * slant)
    return `M0 ${n(front + slant)}L100 ${n(front - slant)}L100 ${n(back - slant)}L0 ${n(back + slant)}Z`
  }
  const front = 100 - lead * 100
  const back = 100 - trail * 100
  // The middle of the front runs ahead; the middle of the back hangs behind.
  const ahead = Math.sin(Math.PI * lead) * 36
  const behind = Math.sin(Math.PI * trail) * 36
  return `M0 ${n(front)}Q50 ${n(front - ahead)} 100 ${n(front)}L100 ${n(back)}Q50 ${n(back + behind)} 0 ${n(back)}Z`
}

function luminance([r, g, b]: [number, number, number]) {
  const part = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : Math.pow((v / 255 + 0.055) / 1.055, 2.4))
  return 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b)
}

function Note({ kicker, heading, body }: { kicker: string; heading: string; body: string }) {
  return (
    <div className="grid min-h-[20rem] content-center gap-3 p-8">
      <p data-rise className="text-sm text-muted-foreground">{kicker}</p>
      <h3 data-rise className="text-title font-pack-heading text-balance">{heading}</h3>
      <p data-rise className="max-w-[44ch] text-body text-muted-foreground">{body}</p>
    </div>
  )
}

const DEFAULT_VIEWS: CurtainView[] = [
  { title: "Work", content: <Note kicker="01, Work" heading="Twelve projects from the last five years" body="Identity, print and wayfinding for libraries, bakeries and one ferry." /> },
  { title: "Studio", content: <Note kicker="02, Studio" heading="Six people in a former sail loft" body="We take on four projects a year and see each one through to the opening day." /> },
  { title: "Contact", content: <Note kicker="03, Contact" heading="Two places are open for next year" body="Tell us what you are building and when it needs to open." /> },
]

export function CurtainWipe({
  views = DEFAULT_VIEWS,
  active,
  defaultActive = 0,
  onChange,
  duration = 0.8,
  hold = 0.45,
  color = "var(--primary)",
  ink = "auto",
  style: kind = "curve",
  direction = "up",
  controls = true,
  autoplay = 0,
  className,
}: CurtainWipeProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const probe = React.useRef<HTMLSpanElement>(null)
  const count = React.useRef<HTMLSpanElement>(null)
  const title = React.useRef<HTMLSpanElement>(null)
  const paths = React.useRef<(SVGPathElement | null)[]>([])
  const reduced = useReducedMotion()
  const total = views.length
  const wrap = (index: number) => (total ? ((Math.round(index) % total) + total) % total : 0)

  const [inner, setInner] = React.useState(defaultActive)
  const wanted = wrap(active !== undefined ? active : inner)
  const [shown, setShown] = React.useState(wanted)
  // The view named on the sheet while a change is running; null when at rest.
  const [cover, setCover] = React.useState<number | null>(null)
  const [said, setSaid] = React.useState("")
  const [touched, setTouched] = React.useState(false)
  const [inkNow, setInkNow] = React.useState(INKS[0])
  const run = React.useRef({ start: -1, swapped: false, to: wanted, focus: false, rise: [] as HTMLElement[] })
  const first = React.useRef(true)

  const layers = kind === "bands" ? 4 : 2
  const tints = Array.from({ length: layers }, (_, i) =>
    i === layers - 1 ? color : `color-mix(in oklab, ${color} ${Math.round((i / (layers - 1)) * 100)}%, var(--ring))`
  )

  const go = (index: number) => {
    const next = wrap(index)
    if (active === undefined) setInner(next)
    onChange?.(next)
  }

  const rest = React.useCallback(() => {
    for (const path of paths.current) path?.setAttribute("d", "")
    for (const el of run.current.rise) {
      el.style.transform = ""
      el.style.opacity = ""
    }
    run.current.rise = []
    if (title.current) title.current.style.transform = "translate3d(0, 120%, 0)"
    if (count.current) count.current.style.transform = "translate3d(0, 120%, 0)"
  }, [])

  // Start a change, or point a running one somewhere else while the box is not yet covered.
  React.useEffect(() => {
    if (wanted === shown && cover === null) return
    if (reduced) {
      rest()
      setShown(wanted)
      setCover(null)
    } else if (cover === null) {
      run.current = { start: -1, swapped: false, to: wanted, focus: false, rise: [] }
      setCover(wanted)
    } else if (!run.current.swapped && run.current.to !== wanted) {
      run.current.to = wanted
      setCover(wanted)
    }
  }, [wanted, shown, cover, reduced, rest])

  useFrame(
    root,
    (time) => {
      const state = run.current
      if (state.start < 0) state.start = time
      const at = time - state.start
      const length = Math.max(duration, 0.05)
      const lag = length * (kind === "bands" ? 0.16 : 0.1)
      const covered = length + lag * (layers - 1)
      const leaving = covered + Math.max(hold, 0)
      const done = Math.max(leaving + covered, leaving + length * 1.15 + state.rise.length * 0.07)

      for (let i = 0; i < layers; i++) {
        const lead = inOut(clamp((at - i * lag) / length))
        const trail = inOut(clamp((at - leaving - (layers - 1 - i) * lag) / length))
        paths.current[i]?.setAttribute("d", sheet(kind, lead, trail))
      }
      // The title comes up once the top sheet is nearly across, and goes as it starts to leave.
      const up = settle(clamp((at - covered + length * 0.3) / (length * 0.6)))
      const away = clamp((at - leaving) / (length * 0.4))
      const lift = (1 - up) * 120 - away * away * 120
      if (title.current) title.current.style.transform = `translate3d(0, ${lift.toFixed(1)}%, 0)`
      if (count.current) count.current.style.transform = `translate3d(0, ${lift.toFixed(1)}%, 0)`

      if (!state.swapped && at >= covered) {
        state.swapped = true
        state.focus = !!panel.current && panel.current.contains(document.activeElement)
        setShown(state.to)
      }
      state.rise.forEach((el, i) => {
        const rise = settle(clamp((at - leaving - length * 0.3 - i * 0.07) / (length * 0.8)))
        el.style.transform = `translate3d(0, ${((1 - rise) * 40).toFixed(1)}px, 0)`
        el.style.opacity = rise.toFixed(3)
      })
      if (at >= done) {
        rest()
        setCover(null)
      }
    },
    cover !== null && !reduced
  )

  // The new view is in place: hide the parts that will rise, keep focus, say what arrived.
  React.useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const state = run.current
    const box = panel.current
    if (box && state.swapped && cover !== null) {
      const marked = Array.from(box.querySelectorAll<HTMLElement>("[data-rise]"))
      state.rise = marked.length ? marked : (Array.from(box.children) as HTMLElement[])
      for (const el of state.rise) el.style.opacity = "0"
    }
    if (box && state.focus) box.focus({ preventScroll: true })
    state.focus = false
    if (views[shown]) setSaid(`${views[shown].title}, view ${shown + 1} of ${total}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown])

  // Ink that can be read on the sheet, whatever colour it was given.
  React.useEffect(() => {
    const pick = () => {
      const el = probe.current
      if (ink !== "auto" || !el) return setInkNow(ink === "auto" ? INKS[0] : ink)
      if (color.trim() === "var(--primary)") return setInkNow(INKS[0])
      const base = luminance(readColor(el, getComputedStyle(el).color))
      let best = INKS[0]
      let most = 0
      for (const candidate of INKS) {
        const other = luminance(readColor(el, candidate))
        const ratio = (Math.max(base, other) + 0.05) / (Math.min(base, other) + 0.05)
        if (ratio > most) {
          most = ratio
          best = candidate
        }
      }
      setInkNow(best)
    }
    pick()
    return onThemeChange(pick)
  }, [color, ink])

  // Running by itself, until someone touches it.
  const started = React.useRef(false)
  React.useEffect(() => {
    if (!(autoplay > 0) || reduced || touched || cover !== null || total < 2) return
    const wait = started.current ? autoplay : Math.min(autoplay, 0.5)
    const timer = window.setTimeout(() => {
      started.current = true
      go(wanted + 1)
    }, wait * 1000)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, reduced, touched, cover, wanted, total])

  React.useEffect(() => rest, [rest])

  if (!total) return null
  const view = views[Math.min(shown, total - 1)]
  const next = cover === null ? null : views[cover]
  const button =
    "grid h-10 w-10 place-items-center rounded-button border border-input bg-card text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

  return (
    <div ref={root} className={cn("relative", className)} onPointerDown={() => setTouched(true)} onKeyDown={() => setTouched(true)}>
      <div className="relative overflow-hidden rounded-card border border-border bg-card [container-type:inline-size]">
        <div
          ref={panel}
          tabIndex={-1}
          role="group"
          aria-label={`${view.title}, view ${Math.min(shown, total - 1) + 1} of ${total}`}
          className="focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {view.content}
        </div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
          <g transform={TURN[direction]}>
            {tints.map((tint, i) => (
              <path
                key={i}
                ref={(el) => {
                  paths.current[i] = el
                }}
                style={{ fill: tint }}
              />
            ))}
          </g>
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center px-[6cqw] text-center" style={{ color: inkNow }}>
          <div>
            <span className="block overflow-hidden text-[clamp(0.75rem,2.6cqw,1.5rem)] tabular-nums opacity-80">
              <span ref={count} className="block will-change-transform" style={{ transform: "translate3d(0, 120%, 0)" }}>
                {next ? `${two((cover as number) + 1)} / ${two(total)}` : ""}
              </span>
            </span>
            <span className="block overflow-hidden py-[0.06em] font-pack-display text-[clamp(2rem,13cqw,8rem)] leading-none tracking-display text-balance">
              <span ref={title} className="block will-change-transform" style={{ transform: "translate3d(0, 120%, 0)" }}>
                {next ? next.title : ""}
              </span>
            </span>
          </div>
        </div>
        <span ref={probe} aria-hidden="true" className="hidden" style={{ color }} />
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
      {controls ? (
        <div className="mt-3 flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            <span className="tabular-nums text-foreground">
              {two(wanted + 1)} / {two(total)}
            </span>
            <span className="ml-3">{views[wanted].title}</span>
          </p>
          <button type="button" className={button} aria-label="Previous view" onClick={() => go(wanted - 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 8H3m4-4L3 8l4 4" />
            </svg>
          </button>
          <button type="button" className={button} aria-label="Next view" onClick={() => go(wanted + 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
        </div>
      ) : null}
    </div>
  )
}
