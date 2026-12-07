"use client"

// Written for this library by the designlang author; no third-party code.
// designlang effects: Ink marks. Reworked from one of our own sites.
// A headline with small pen marks drawn round it, one stroke after another:
// a ring round a word, a squiggle under a phrase, an arrow pointing at the
// ring, short lines flicking off it, and sparkles, an asterisk and a plus in
// the margins. Every mark is a path made here in code. The strokes pass
// through a noise filter that bends them, lets the ink pool where strokes
// meet and leaves small dry gaps, and a thinner second pass sits a little
// off the first, so the marks read as ink from a pen and not as vector lines.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, seeded, useFrame, useInView, useReducedMotion } from "./lib/fx"

const HOLD = 2.6 // seconds a finished drawing stays before a loop starts again
const FADE = 0.4

const useIsoEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

type Pt = [number, number]
type Box = { x: number; y: number; w: number; h: number }
type Geo = { w: number; h: number; font: number; head: Box; rings: Box[]; lines: Box[] }
type Stroke = { d: string; len: number; fill?: boolean; start: number; end: number }

const n1 = (n: number) => n.toFixed(1)
const at = (p: Pt) => `${n1(p[0])} ${n1(p[1])}`
const far = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** A smooth line through every point. */
function through(pts: Pt[]): string {
  let d = `M${at(pts[0])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    d += ` C${at([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${at([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${at(p2)}`
  }
  return d
}

/** Where the words to mark sit in the headline. Marks never overlap; the ring wins. */
function split(text: string, circled: string, underlined: string) {
  const find = (needle: string, kind: "ring" | "line") => {
    const index = needle.trim() ? text.toLowerCase().indexOf(needle.trim().toLowerCase()) : -1
    return index < 0 ? null : { from: index, to: index + needle.trim().length, kind }
  }
  const ring = find(circled, "ring")
  let line = find(underlined, "line")
  if (ring && line && line.from < ring.to && ring.from < line.to) line = null
  const spans = [ring, line].filter((s): s is NonNullable<typeof s> => !!s).sort((a, b) => a.from - b.from)
  const out: { text: string; kind?: "ring" | "line" }[] = []
  let cursor = 0
  for (const span of spans) {
    if (span.from > cursor) out.push({ text: text.slice(cursor, span.from) })
    out.push({ text: text.slice(span.from, span.to), kind: span.kind })
    cursor = span.to
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor) })
  return out
}

/** Every stroke of the drawing, in the order the pen makes them, in the wrapper's own pixels. */
function draw(geo: Geo, seed: number, scatter: boolean, arrow: boolean): Stroke[] {
  const random = seeded(Math.round(seed) * 613 + 29)
  const wob = (amount: number) => (random() - 0.5) * 2 * amount
  const em = geo.font
  const raw: { d: string; len: number; fill?: boolean; rest?: number }[] = []
  // A straight stroke made by hand: it bows a little.
  const dash = (a: Pt, b: Pt) => {
    const len = far(a, b)
    const bow = wob(len * 0.09)
    const mid: Pt = [(a[0] + b[0]) / 2 - ((b[1] - a[1]) / len) * bow, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / len) * bow]
    raw.push({ d: `M${at(a)} Q${at(mid)} ${at(b)}`, len })
  }
  const sparkle = (cx: number, cy: number, r: number) => {
    const k = r * 0.17
    const tips: Pt[] = [[cx + wob(r * 0.05), cy - r], [cx + r * 0.8, cy + wob(r * 0.05)], [cx + wob(r * 0.05), cy + r], [cx - r * 0.8, cy + wob(r * 0.05)]]
    const waist: Pt[] = [[cx + k, cy - k], [cx + k, cy + k], [cx - k, cy + k], [cx - k, cy - k]]
    raw.push({ d: `M${at(tips[0])} ${waist.map((c, i) => `Q${at(c)} ${at(tips[(i + 1) % 4])}`).join(" ")}Z`, len: r * 5, fill: true, rest: 0.2 })
  }

  // 1. A squiggle under each line of the underlined words.
  for (const box of geo.lines) {
    const y = box.y + box.h * 0.8 + em * 0.11
    const waves = Math.max(3, Math.round(box.w / (em * 0.36)))
    const step = box.w / waves
    const amp = em * 0.075
    let d = `M${at([box.x - em * 0.04, y + wob(amp * 0.4)])}`
    for (let i = 0; i < waves; i++) {
      const lift = (i % 2 ? amp : -amp) * (1 + wob(0.3))
      d += ` Q${at([box.x + (i + 0.5) * step + wob(step * 0.12), y + lift * 2])} ${at([box.x + (i + 1) * step + (i === waves - 1 ? em * 0.05 : 0), y - (i + 1) * (em * 0.006)])}`
    }
    raw.push({ d, len: box.w * 1.25, rest: 0.15 })
  }

  // 2. A ring round each line of the circled words: one and a bit turns, ending outside where it began.
  const rings = geo.rings.map((box) => ({ cx: box.x + box.w / 2, cy: box.y + box.h * 0.8 - em * 0.29, rx: box.w / 2 + em * 0.2, ry: em * 0.49 }))
  for (const ring of rings) {
    const count = 16
    const from = (-152 + wob(8)) * (Math.PI / 180)
    const sweep = (392 + random() * 16) * (Math.PI / 180)
    const pts: Pt[] = []
    for (let i = 0; i <= count; i++) {
      const a = from + (sweep * i) / count
      const grow = 0.95 + 0.13 * (i / count) + wob(0.022)
      pts.push([ring.cx + Math.cos(a) * ring.rx * grow, ring.cy + Math.sin(a) * ring.ry * grow])
    }
    raw.push({ d: through(pts), len: Math.PI * 2.2 * Math.sqrt((ring.rx * ring.rx + ring.ry * ring.ry) / 2), rest: 0.15 })
  }

  // What the arrow and the flick lines belong to: the first ring, or failing that the first squiggle.
  const first = rings[0] || (geo.lines[0] ? { cx: geo.lines[0].x + geo.lines[0].w / 2, cy: geo.lines[0].y + geo.lines[0].h * 0.5, rx: geo.lines[0].w / 2, ry: geo.lines[0].h * 0.5 } : null)
  // The arrow comes in from the margin nearer the words, leaning towards the middle of the block.
  const above = first ? first.cy <= geo.head.y + geo.head.h / 2 + 1 : true
  const side = first && first.cx > geo.w / 2 ? -1 : 1
  const up = above ? -1 : 1

  // 3. Three short lines flicking off the ring, on the side away from the arrow.
  if (scatter && rings[0]) {
    const ring = rings[0]
    for (const lean of [-0.42, 0, 0.42]) {
      const a = Math.atan2(up * 0.3, -side) + lean * 0.7 * -side + wob(0.06)
      const dir: Pt = [Math.cos(a), Math.sin(a)]
      // The three start a little apart along the end of the ring and open out like a fan.
      const edge: Pt = [ring.cx - side * (ring.rx * 1.05 + em * 0.16) + Math.abs(lean) * side * em * 0.12, ring.cy + up * ring.ry * 0.25 + lean * em * 0.5]
      const reach = em * (lean ? 0.2 : 0.27)
      dash(edge, [edge[0] + dir[0] * reach, edge[1] + dir[1] * reach])
    }
    raw[raw.length - 1].rest = 0.15
  }

  // 4. The arrow: a shaft that sweeps across and comes down on the words, then the two strokes of its head.
  if (arrow && first) {
    const tip: Pt = [first.cx + side * first.rx * 0.5, first.cy + up * (first.ry + em * 0.16)]
    const edge = above ? Math.max(em * 0.14, tip[1] - em * 0.62) : Math.min(geo.h - em * 0.14, tip[1] + em * 0.62)
    const tail: Pt = [clamp(tip[0] + side * em * 1.7, geo.head.x, geo.head.x + geo.head.w), edge]
    const bend: Pt = [tip[0] + side * em * 0.12, tail[1] + wob(em * 0.04)]
    raw.push({ d: `M${at(tail)} Q${at(bend)} ${at(tip)}`, len: far(tail, bend) + far(bend, tip) * 0.8, rest: 0.05 })
    const back = Math.atan2(bend[1] - tip[1], bend[0] - tip[0])
    for (const turn of [0.55, -0.5]) {
      const a = back + turn + wob(0.05)
      dash([tip[0] + Math.cos(a) * em * 0.26, tip[1] + Math.sin(a) * em * 0.26], tip)
    }
    raw[raw.length - 1].rest = 0.2
  }

  // 5. The margins: a sparkle and an asterisk above, a small sparkle and a plus below.
  if (scatter) {
    const box = geo.head
    // Each mark sits just outside a corner of the words, and stays inside the wrapper.
    const put = (x: number, y: number, r: number): Pt => [clamp(x, r + 3, geo.w - r - 3), clamp(y, r + 3, geo.h - r - 3)]
    const big = put(box.x + box.w + em * 0.44, box.y - em * 0.26, em * 0.34)
    sparkle(big[0], big[1], em * 0.34)
    const star = em * 0.21
    const c = put(box.x - em * 0.46, box.y + em * 0.12, star)
    for (const turn of [90, 30, 150]) {
      const a = (turn + wob(7)) * (Math.PI / 180)
      dash([c[0] - Math.cos(a) * star, c[1] - Math.sin(a) * star], [c[0] + Math.cos(a) * star, c[1] + Math.sin(a) * star])
    }
    raw[raw.length - 1].rest = 0.2
    const small = put(box.x - em * 0.4, box.y + box.h + em * 0.3, em * 0.19)
    sparkle(small[0], small[1], em * 0.19)
    const plus = em * 0.14
    const q = put(box.x + box.w + em * 0.5, box.y + box.h + em * 0.48, plus)
    dash([q[0] + wob(1), q[1] - plus], [q[0] + wob(1), q[1] + plus])
    dash([q[0] - plus, q[1] + wob(1)], [q[0] + plus, q[1] + wob(1)])
  }

  // Time: a long stroke takes longer than a short one, and the pen lifts between them.
  let clock = 0
  const timed = raw.map((stroke) => {
    const start = clock
    clock += 0.25 + Math.min(stroke.len / (em * 3.2), 2.4)
    const end = clock
    clock += 0.1 + (stroke.rest || 0)
    return { d: stroke.d, len: stroke.len, fill: stroke.fill, start, end }
  })
  return timed.map((stroke) => ({ ...stroke, start: stroke.start / clock, end: stroke.end / clock }))
}

export type InkMarksProps = {
  /** The headline. */
  text?: string
  /** Words in the headline to draw a ring round. Leave empty for no ring. */
  circled?: string
  /** Words in the headline to draw a squiggle under. Leave empty for none. */
  underlined?: string
  /** Draw the small marks too: sparkles, an asterisk, a plus and the lines flicking off the ring. */
  scatter?: boolean
  /** Draw an arrow pointing at the marked words. */
  arrow?: boolean
  /** Colour of the ink. Any CSS colour. */
  color?: string
  /** Colour the sparkles are filled with. Any CSS colour. */
  accent?: string
  /** Width of the pen, in px at a 56px headline; it scales with the type. */
  thickness?: number
  /** How far the ink strays from a clean line. 0 is a clean vector stroke. */
  roughness?: number
  /** Seconds the whole drawing takes. */
  duration?: number
  /** Draw it again after a pause. Off, it draws once and stays. */
  loop?: boolean
  /** Changes the wobble of the hand; give two headlines different numbers. */
  seed?: number
  /** The element the headline is. */
  as?: "h1" | "h2" | "h3" | "p"
  /** Type and spacing for the headline. The marks take their size from its font size. */
  className?: string
}

export function InkMarks({
  text = "The whole week, booked in one sitting",
  circled = "one sitting",
  underlined = "whole week",
  scatter = true,
  arrow = true,
  color = "var(--foreground)",
  accent = "var(--primary)",
  thickness = 3,
  roughness = 3,
  duration = 3.2,
  loop = false,
  seed = 4,
  as = "h2",
  className,
}: InkMarksProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const id = (name: string) => `fx-ink-marks-${name}-${uid}`
  const root = React.useRef<HTMLDivElement>(null)
  const head = React.useRef<HTMLElement>(null)
  const ink = React.useRef<SVGGElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(root, { once: true })
  const [geo, setGeo] = React.useState<Geo | null>(null)
  const [finished, setFinished] = React.useState(false)
  const parts = React.useMemo(() => split(text, circled, underlined), [text, circled, underlined])

  // Read where the headline and the marked words are, in the wrapper's own pixels.
  useIsoEffect(() => {
    const el = root.current
    const title = head.current
    if (!el || !title) return
    const measure = () => {
      const frame = el.getBoundingClientRect()
      if (frame.width < 2) return
      const box = (r: DOMRect): Box => ({ x: Math.round(r.left - frame.left), y: Math.round(r.top - frame.top), w: Math.round(r.width), h: Math.round(r.height) })
      const boxes = (kind: string) => [...title.querySelectorAll(`[data-ink="${kind}"]`)].flatMap((span) => [...span.getClientRects()]).filter((r) => r.width > 2).map(box)
      // The box of the words themselves, which is narrower than the heading when its lines are centred or balanced.
      const range = document.createRange()
      range.selectNodeContents(title)
      const words = [...range.getClientRects()].filter((r) => r.width > 1)
      const edge = words.reduce((m, r) => ({ l: Math.min(m.l, r.left), t: Math.min(m.t, r.top), r: Math.max(m.r, r.right), b: Math.max(m.b, r.bottom) }), { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity })
      const ink = words.length ? box(new DOMRect(edge.l, edge.t, edge.r - edge.l, edge.b - edge.t)) : box(title.getBoundingClientRect())
      const next: Geo = { w: Math.round(frame.width), h: Math.round(frame.height), font: parseFloat(getComputedStyle(title).fontSize) || 32, head: ink, rings: boxes("ring"), lines: boxes("line") }
      setGeo((old) => (old && JSON.stringify(old) === JSON.stringify(next) ? old : next))
    }
    measure()
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    watch?.observe(el)
    watch?.observe(title)
    let alive = true
    document.fonts?.ready.then(() => alive && measure())
    return () => {
      alive = false
      watch?.disconnect()
    }
  }, [parts])

  const strokes = React.useMemo(() => (geo ? draw(geo, seed, scatter, arrow) : []), [geo, seed, scatter, arrow])

  // Progress is written straight to the paths, so a frame costs a few styles and no render.
  const started = React.useRef(-1)
  const paint = React.useCallback(
    (p: number, alpha: number) => {
      const group = ink.current
      if (!group) return
      group.style.opacity = alpha.toFixed(3)
      for (const el of group.querySelectorAll<SVGPathElement>("[data-stroke]")) {
        const stroke = strokes[Number(el.dataset.stroke)]
        if (!stroke) continue
        const linear = clamp((p - stroke.start) / (stroke.end - stroke.start))
        const k = linear * linear * (3 - 2 * linear)
        if (el.dataset.fill !== undefined) el.style.opacity = (clamp((p - stroke.end) / 0.04) * 0.9).toFixed(3)
        else {
          el.style.strokeDashoffset = (1 - k).toFixed(4)
          el.style.opacity = k > 0 ? "1" : "0"
        }
      }
    },
    [strokes]
  )

  const still = reduced || finished
  // Before the paint: finished ink when nothing is to move, an empty page otherwise.
  useIsoEffect(() => {
    if (still) paint(1, 1)
    else if (started.current < 0) paint(0, 1)
  }, [still, paint])
  // A new length or a loop switched on starts the pen again.
  React.useEffect(() => {
    started.current = -1
    setFinished(false)
  }, [duration, loop, seed])

  useFrame(
    root,
    (time) => {
      if (!strokes.length) return
      if (started.current < 0) started.current = time
      const length = Math.max(duration, 0.3)
      let t = time - started.current
      if (loop && t > length + HOLD + FADE) {
        started.current = time
        t = 0
      }
      paint(clamp(t / length), loop ? 1 - clamp((t - length - HOLD) / FADE) : 1)
      if (!loop && t >= length) setFinished(true)
    },
    inView && !still
  )

  const Tag = as as "h2"
  const size = geo ? clamp(geo.font / 56, 0.55, 1.3) : 1
  const pen = thickness * size
  const dashed = { pathLength: 1, strokeDasharray: "1 2", strokeDashoffset: still ? 0 : 1 }
  return (
    <div ref={root} className={cn("relative inline-block max-w-full px-[0.9em] pt-[0.95em] pb-[1em] text-foreground", className)}>
      <Tag ref={head as React.RefObject<HTMLHeadingElement>} className="m-0 [font:inherit] [letter-spacing:inherit] text-balance">
        {parts.map((part, i) =>
          part.kind ? (
            <span key={i} data-ink={part.kind} className={part.text.length <= 18 ? "whitespace-nowrap" : undefined}>
              {part.text}
            </span>
          ) : (
            <React.Fragment key={i}>{part.text}</React.Fragment>
          )
        )}
      </Tag>
      {geo ? (
        <svg aria-hidden="true" viewBox={`0 0 ${geo.w} ${geo.h}`} className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none">
          <defs>
            {/* The pen: bent by noise, pooled where strokes meet, with small dry gaps. */}
            <filter id={id("wet")} filterUnits="userSpaceOnUse" x={-24} y={-24} width={geo.w + 48} height={geo.h + 48}>
              <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={seed} result="bend" />
              <feDisplacementMap in="SourceGraphic" in2="bend" scale={roughness * 1.6 * size} xChannelSelector="R" yChannelSelector="G" result="bent" />
              <feGaussianBlur in="bent" stdDeviation={roughness > 0 ? 0.55 * size : 0} result="soft" />
              <feComponentTransfer in="soft" result="pooled">
                <feFuncA type="linear" slope={roughness > 0 ? 5 : 1} intercept={roughness > 0 ? -1.7 : 0} />
              </feComponentTransfer>
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed={seed + 3} result="grain" />
              <feColorMatrix in="grain" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${roughness > 0 ? -9 : 0} 0 0 0 ${roughness > 0 ? (7.4 - roughness * 0.12).toFixed(2) : 1}`} result="paper" />
              <feComposite in="pooled" in2="paper" operator="in" />
            </filter>
            {/* The second pass: thinner, bent a different way, so it strays from the first. */}
            <filter id={id("dry")} filterUnits="userSpaceOnUse" x={-24} y={-24} width={geo.w + 48} height={geo.h + 48}>
              <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed={seed + 11} />
              <feDisplacementMap in="SourceGraphic" scale={roughness * 2.6 * size} xChannelSelector="G" yChannelSelector="R" />
            </filter>
          </defs>
          <g ref={ink} strokeLinecap="round" strokeLinejoin="round">
            <g filter={`url(#${id("wet")})`}>
              {strokes.map((stroke, i) => (stroke.fill ? <path key={i} data-stroke={i} data-fill="" d={stroke.d} fill={accent} style={{ opacity: still ? 0.9 : 0 }} /> : null))}
              {strokes.map((stroke, i) => (
                <path key={i} data-stroke={i} d={stroke.d} stroke={color} strokeWidth={pen} {...dashed} />
              ))}
            </g>
            {roughness > 0 ? (
              <g filter={`url(#${id("dry")})`} opacity="0.55">
                {strokes.map((stroke, i) => (
                  <path key={i} data-stroke={i} d={stroke.d} stroke={color} strokeWidth={pen * 0.4} {...dashed} />
                ))}
              </g>
            ) : null}
          </g>
        </svg>
      ) : null}
    </div>
  )
}
