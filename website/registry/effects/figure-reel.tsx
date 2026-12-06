"use client"

// designlang effects: Figure reel.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A short looping film of line drawings beside the text they explain. Each
// drawing is inked in stroke by stroke when its turn comes, a bar of segments
// under the screen fills to time it, and pointing at a paragraph, or pressing
// a segment, jumps to its drawing.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useFrame, useReducedMotion } from "./lib/fx"

export type FigureReelFrame = {
  /** A word or two, shown in bold under the screen and at the head of its paragraph. */
  title: string
  /** One line under the screen saying what the drawing shows. */
  caption?: string
  /** The paragraph this drawing goes with. */
  body?: React.ReactNode
  /** SVG shapes, drawn in the reel's viewBox with stroke only. Mark a solid dot with data-fill. */
  art: React.ReactNode
}

export type FigureReelProps = {
  /** The drawings, in order. */
  frames?: FigureReelFrame[]
  /** Seconds each drawing stays up. */
  duration?: number
  /** Seconds the pen takes to ink a drawing in. */
  draw?: number
  /** Move on by itself. */
  autoplay?: boolean
  /** Show the paragraphs beside the screen. */
  showText?: boolean
  /** Colour of the lines. Any CSS colour. */
  color?: string
  /** First highlight colour in the stock drawings, and the start of the progress fill. */
  accent?: string
  /** Second highlight colour, and the end of the progress fill. */
  accentTo?: string
  /** The box every drawing is made in. */
  viewBox?: string
  /** The accessible name of the reel. */
  label?: string
  className?: string
}

const A = "var(--fx-figure-a)"
const B = "var(--fx-figure-b)"

const DEFAULT_FRAMES: FigureReelFrame[] = [
  {
    title: "Book",
    caption: "A patient picks a free slot in the week.",
    body: "Patients pick a time from the gaps you open. The booking lands in the diary without a phone call.",
    art: (
      <>
        <rect x="110" y="36" width="260" height="140" rx="10" />
        <path d="M110 66H370" />
        <path d="M162 66V176M214 66V176M266 66V176M318 66V176" opacity="0.55" />
        <path d="M110 103H370M110 140H370" opacity="0.55" />
        {[136, 188, 240, 292, 344].map((x) => (
          <circle key={x} data-fill cx={x} cy="51" r="3" />
        ))}
        <rect x="118" y="73" width="36" height="23" rx="5" stroke={A} />
        <rect x="222" y="110" width="36" height="23" rx="5" stroke={A} />
        <rect x="326" y="73" width="36" height="23" rx="5" stroke={A} />
        <rect x="170" y="147" width="36" height="23" rx="5" stroke={A} />
        <rect x="274" y="110" width="36" height="23" rx="5" stroke={B} strokeWidth="2.6" />
        <path d="M284 122l5 5 10-11" stroke={B} strokeWidth="2.6" />
        <path d="M322 142v24l7-6 5 12 5-2-5-12 9-1z" />
      </>
    ),
  },
  {
    title: "Remind",
    caption: "A text the day before, confirmed with one tap.",
    body: "A text goes out the day before each visit. One tap confirms it, or hands the slot back.",
    art: (
      <>
        <rect x="196" y="22" width="88" height="166" rx="14" />
        <path d="M228 34H252M226 176H254" />
        <rect x="206" y="58" width="58" height="30" rx="9" stroke={A} />
        <path d="M214 68H254M214 78H242" stroke={A} />
        <rect x="228" y="100" width="46" height="24" rx="9" stroke={B} strokeWidth="2.6" />
        <path d="M242 112l5 5 10-10" stroke={B} strokeWidth="2.6" />
        <path d="M92 120v-14a18 18 0 0 1 36 0v14l7 9H85z" />
        <path d="M104 137a6 6 0 0 0 12 0" />
        <path d="M74 86a36 36 0 0 1 11-22M135 64a36 36 0 0 1 11 22" opacity="0.6" />
        <path d="M150 112H188" strokeDasharray="3 6" opacity="0.7" />
        <circle cx="378" cy="106" r="28" />
        <path d="M378 88v18l12 8" stroke={B} />
        <path d="M292 106H342" strokeDasharray="3 6" opacity="0.7" />
      </>
    ),
  },
  {
    title: "Refill",
    caption: "A freed slot goes to the next person waiting.",
    body: "When a slot is handed back, the next person on the waiting list is offered it and has an hour to accept.",
    art: (
      <>
        <path d="M66 152H414" opacity="0.5" />
        <circle cx="96" cy="84" r="11" opacity="0.6" />
        <path d="M78 128a18 18 0 0 1 36 0" opacity="0.6" />
        <circle cx="156" cy="84" r="11" />
        <path d="M138 128a18 18 0 0 1 36 0" />
        <circle cx="216" cy="84" r="11" stroke={B} strokeWidth="2.6" />
        <path d="M198 128a18 18 0 0 1 36 0" stroke={B} strokeWidth="2.6" />
        <path d="M252 106H318M308 96l10 10-10 10" stroke={B} />
        <rect x="336" y="70" width="72" height="68" rx="10" stroke={A} />
        <path d="M350 92H394M350 106H380" stroke={A} />
        <circle data-fill cx="394" cy="122" r="4.5" fill={B} />
        <circle data-fill cx="96" cy="166" r="3" opacity="0.6" />
        <circle data-fill cx="156" cy="166" r="3" />
        <circle data-fill cx="216" cy="166" r="3" fill={B} />
      </>
    ),
  },
  {
    title: "Report",
    caption: "Visits kept, month by month.",
    body: "Missed visits, busy hours and empty chair time for each room, sent on the first of the month.",
    art: (
      <>
        <path d="M110 30V170H384" />
        <path d="M110 100H384" strokeDasharray="2 6" opacity="0.5" />
        <rect x="132" y="120" width="26" height="50" rx="3" />
        <rect x="176" y="92" width="26" height="78" rx="3" />
        <rect x="220" y="108" width="26" height="62" rx="3" />
        <rect x="264" y="66" width="26" height="104" rx="3" stroke={A} />
        <rect x="308" y="82" width="26" height="88" rx="3" stroke={A} />
        <path d="M145 104L189 76 233 90 277 48 321 62 362 36" stroke={B} strokeWidth="2.6" />
        {[
          [145, 104],
          [189, 76],
          [233, 90],
          [277, 48],
          [321, 62],
          [362, 36],
        ].map(([x, y]) => (
          <circle key={x} data-fill cx={x} cy={y} r="4" fill={B} />
        ))}
      </>
    ),
  },
]

export function FigureReel({
  frames = DEFAULT_FRAMES,
  duration = 5,
  draw = 1.1,
  autoplay = true,
  showText = true,
  color = "var(--foreground)",
  accent = "var(--primary)",
  accentTo = "var(--ring)",
  viewBox = "0 0 480 210",
  label = "How it works",
  className,
}: FigureReelProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const screen = React.useRef<HTMLDivElement>(null)
  const arts = React.useRef<(SVGSVGElement | null)[]>([])
  const fills = React.useRef<(HTMLSpanElement | null)[]>([])
  const reduced = useReducedMotion()
  const [index, setIndex] = React.useState(0)
  const [userPaused, setUserPaused] = React.useState(false)
  const [hovering, setHovering] = React.useState(false)
  const elapsed = React.useRef(0)

  const count = frames.length
  const at = count ? Math.min(index, count - 1) : 0
  const running = autoplay && !reduced && count > 1
  const paused = userPaused || hovering

  const show = (next: number) => {
    elapsed.current = 0
    setIndex(next)
  }

  // The lit segment's fill is the clock: when it is full the next drawing plays.
  useFrame(
    root,
    (_time, delta) => {
      if (!paused) elapsed.current += delta
      const share = Math.min(1, elapsed.current / Math.max(0.5, duration))
      const fill = fills.current[at]
      if (fill) fill.style.scale = `${share} 1`
      if (share >= 1) show((at + 1) % count)
    },
    running
  )

  // Segments other than the lit one are full if passed and empty if to come.
  React.useEffect(() => {
    fills.current.forEach((fill, i) => {
      if (fill) fill.style.scale = `${i < at || (i === at && !running) ? 1 : 0} 1`
    })
  }, [at, running, count])

  // Ink the drawing in: strokes one after another, solid dots popping last.
  React.useEffect(() => {
    if (screen.current) screen.current.style.opacity = "1"
    const svg = arts.current[at]
    if (!svg || reduced || typeof svg.animate !== "function") return
    const shapes = Array.from(svg.querySelectorAll<SVGGeometryElement>("path, line, polyline, polygon, circle, ellipse, rect"))
    const length = Math.max(0.2, draw) * 1000
    const step = Math.min(90, (length * 1.2) / Math.max(1, shapes.length))
    const easing = "cubic-bezier(0.4, 0, 0.2, 1)"
    const running = shapes.map((shape, i) => {
      const delay = 120 + i * step
      if (shape.hasAttribute("data-fill")) {
        shape.style.transformBox = "fill-box"
        shape.style.transformOrigin = "center"
        return shape.animate(
          [
            { opacity: 0, scale: "0.2" },
            { scale: "1.25", offset: 0.7 },
            { scale: "1" },
          ],
          { duration: 420, delay: delay + length * 0.5, easing, fill: "backwards" }
        )
      }
      // A stroke that is dashed on purpose fades in instead of being drawn.
      if (shape.hasAttribute("stroke-dasharray")) return shape.animate([{ opacity: 0 }, {}], { duration: 500, delay: delay + length * 0.4, easing, fill: "backwards" })
      shape.setAttribute("pathLength", "1")
      return shape.animate(
        [
          { strokeDasharray: "1 1", strokeDashoffset: 1 },
          { strokeDasharray: "1 1", strokeDashoffset: 0 },
        ],
        { duration: length, delay, easing, fill: "backwards" }
      )
    })
    return () => running.forEach((animation) => animation.cancel())
  }, [at, reduced, draw, frames])

  const frame = frames[at]
  const vars = { "--fx-figure-a": accent, "--fx-figure-b": accentTo } as React.CSSProperties
  const [, , boxWidth, boxHeight] = viewBox.split(/[\s,]+/).map(Number)

  if (!frame) return null

  return (
    <div ref={root} className={cn("grid w-full min-w-0 gap-6", showText && "md:grid-cols-[1.25fr_1fr] md:items-center", className)} style={vars}>
      <div role="group" aria-label={label} className="min-w-0">
        <div
          ref={screen}
          role="img"
          aria-label={frame.caption ? `${frame.title}: ${frame.caption}` : frame.title}
          className="relative isolate overflow-hidden rounded-card border border-border bg-card motion-safe:opacity-0"
          style={{
            aspectRatio: `${boxWidth || 480} / ${boxHeight || 210}`,
            boxShadow: `0 0 0 1px color-mix(in oklab, ${accent} 22%, transparent), 0 24px 60px -24px color-mix(in oklab, ${accent} 60%, transparent)`,
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{
              backgroundImage: `radial-gradient(60% 90% at 85% 0%, color-mix(in oklab, ${accent} 34%, transparent), transparent), radial-gradient(50% 80% at 0% 100%, color-mix(in oklab, ${accentTo} 14%, transparent), transparent), radial-gradient(color-mix(in oklab, ${color} 16%, transparent) 1px, transparent 1.5px)`,
              backgroundSize: "auto, auto, 16px 16px",
            }}
          />
          {frames.map((each, i) => (
            <svg
              key={i}
              ref={(el) => void (arts.current[i] = el)}
              viewBox={viewBox}
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={cn(
                "absolute inset-0 size-full transition-opacity duration-500 motion-reduce:transition-none [&_[data-fill]]:stroke-none [&_[data-fill]:not([fill])]:fill-current",
                i === at ? "opacity-100" : "opacity-0"
              )}
              style={{ color, filter: `drop-shadow(0 0 5px color-mix(in oklab, ${accent} 60%, transparent))` }}
            >
              {each.art}
            </svg>
          ))}
        </div>

        <div className="mt-3 flex gap-1.5">
          {frames.map((each, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show ${each.title}`}
              aria-current={i === at ? "step" : undefined}
              onClick={() => show(i)}
              className="group grid h-6 min-w-0 flex-1 cursor-pointer items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="block h-[3px] overflow-hidden rounded-full bg-input transition-[height] motion-reduce:transition-none group-hover:h-[5px]">
                <span
                  ref={(el) => void (fills.current[i] = el)}
                  className="block h-full origin-left rounded-full"
                  style={{ background: `linear-gradient(90deg, ${accent}, ${accentTo})`, scale: `${i < at || (i === at && !running) ? 1 : 0} 1` }}
                />
              </span>
            </button>
          ))}
        </div>

        <div className="mt-1.5 flex items-start justify-between gap-4">
          <p aria-live={paused || !running ? "polite" : "off"} className="min-h-10 min-w-0 text-sm text-muted-foreground">
            <b className="mr-2 font-pack-heading text-foreground">{frame.title}</b>
            {frame.caption}
          </p>
          {running ? (
            <button
              type="button"
              aria-pressed={userPaused}
              onClick={() => setUserPaused((now) => !now)}
              className="shrink-0 rounded-button px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors motion-reduce:transition-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {userPaused ? "Play" : "Pause"}
            </button>
          ) : null}
        </div>
      </div>

      {showText ? (
        <ol className="grid min-w-0 gap-1">
          {frames.map((each, i) => (
            <li
              key={i}
              onPointerEnter={() => {
                setHovering(true)
                if (i !== at) show(i)
              }}
              onPointerLeave={() => setHovering(false)}
              className={cn(
                "border-l-2 py-2 pl-4 text-sm leading-relaxed transition-colors duration-300 motion-reduce:transition-none",
                i === at ? "text-foreground" : "border-border text-muted-foreground"
              )}
              style={i === at ? { borderColor: accentTo } : undefined}
            >
              <b className="font-pack-heading text-foreground">{each.title}.</b> {each.body}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}
