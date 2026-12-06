"use client"

// designlang effects: Flap board.
// Written for the library; no third-party code.
// A departure-board row of character tiles. Each tile flips forward through
// the alphabet, the top half folding down over the next character, until it
// lands on its letter; tiles settle from left to right. Give it several
// messages separated by | and it moves from one to the next. Characters take
// a second colour while they are still flipping.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type FlapBoardProps = {
  /** What the board says. Several messages are separated by | and shown in turn. */
  text?: string
  /** Tiles in a row. Longer messages wrap onto more rows, four at most. */
  columns?: number
  /** Flips a second for one tile. */
  flipSpeed?: number
  /** Seconds between one column starting and the next. */
  stagger?: number
  /** Seconds a finished message stays before the next one. */
  hold?: number
  /** Width of a tile in px at most; tiles shrink to fit a narrow container. */
  size?: number
  /** Whether it goes back to the first message after the last. */
  loop?: boolean
  /** Tiles in the text colour with the page colour for the letters. */
  inverted?: boolean
  /** Colour of a character while its tile is still flipping. Any CSS colour. */
  color?: string
  className?: string
}

const ORDER = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:-/&'+"
const MOST_FLIPS = 9
const GAP = 3
// The shadow on a moving flap: a middle tone, so it shows on light and dark tiles.
const SHADE = "color-mix(in oklab, var(--foreground) 45%, var(--background))"
const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// A message as rows of at most `columns` characters, broken between words.
function wrap(message: string, columns: number): string[] {
  const rows: string[] = []
  let row = ""
  for (let word of message.split(/\s+/).filter(Boolean)) {
    while (word.length > columns) {
      if (row) rows.push(row)
      rows.push(word.slice(0, columns))
      word = word.slice(columns)
      row = ""
    }
    if (!row) row = word
    else if (row.length + 1 + word.length <= columns) row += ` ${word}`
    else {
      rows.push(row)
      row = word
    }
  }
  if (row) rows.push(row)
  return rows.slice(0, 4)
}

// The characters a tile shows on its way from one to another: forward through
// the alphabet, skipping some when it is a long way.
function path(from: string, to: string): string[] {
  if (from === to) return []
  const a = ORDER.indexOf(from)
  const b = ORDER.indexOf(to)
  if (a < 0 || b < 0) return [to]
  const far = (b - a + ORDER.length) % ORDER.length
  const steps = Math.min(far, MOST_FLIPS)
  return Array.from({ length: steps }, (_, i) => ORDER[(a + Math.round((far * (i + 1)) / steps)) % ORDER.length])
}

type Tile = {
  el: HTMLElement
  top: HTMLElement
  bottom: HTMLElement
  flapTop: HTMLElement
  flapTopGlyph: HTMLElement
  flapTopShade: HTMLElement
  flapBottom: HTMLElement
  flapBottomGlyph: HTMLElement
  flapBottomShade: HTMLElement
  shown: string
  queue: string[]
  from: number
  startAt: number
}

export function FlapBoard({
  text = "NOW BOOKING|NEXT: 09:40|ROOM 3 FREE|WAITLIST: 2",
  columns = 11,
  flipSpeed = 18,
  stagger = 0.07,
  hold = 2.2,
  size = 56,
  loop = true,
  inverted = false,
  color = "var(--ring)",
  className,
}: FlapBoardProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const cols = clamp(Math.round(columns) || 1, 1, 40)
  const messages = React.useMemo(() => {
    const list = text.split("|").map((part) => part.replace(/\s+/g, " ").trim().toUpperCase()).filter(Boolean)
    return list.length ? list : [""]
  }, [text])
  const { boards, rows } = React.useMemo(() => {
    const wrapped = messages.map((message) => wrap(message, cols))
    const count = Math.max(1, ...wrapped.map((lines) => lines.length))
    return {
      rows: count,
      boards: wrapped.map((lines) => Array.from({ length: count }, (_, r) => (lines[r] || "").padEnd(cols, " ")).join("")),
    }
  }, [messages, cols])

  const [spoken, setSpoken] = React.useState(0)
  const [live, setLive] = React.useState(false)
  const engine = React.useRef({ tiles: [] as Tile[], message: -1, phase: "wait" as "wait" | "flip" | "hold" | "rest", until: 0, now: 0 })
  const settings = React.useRef({ boards, cols, flipSpeed, stagger, hold, loop, color })
  settings.current = { boards, cols, flipSpeed, stagger, hold, loop, color }

  const begin = (index: number, at: number) => {
    const state = engine.current
    const { boards: all, cols: width, stagger: step } = settings.current
    const target = all[index] || ""
    state.tiles.forEach((tile, i) => {
      tile.queue = path(tile.shown, target[i] || " ")
      tile.startAt = at + (i % width) * step + Math.floor(i / width) * step * 2.5
    })
    state.message = index
    state.phase = "flip"
    setSpoken(index)
  }

  // Take hold of the tiles: start blank and flip to the first message. When
  // the messages change, carry on from whatever each tile shows now.
  useIsoEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const state = engine.current
    const before = state.tiles
    state.tiles = Array.from(el.querySelectorAll<HTMLElement>("[data-tile]")).map((tile, i) => {
      const part = (name: string) => tile.querySelector(`[data-part="${name}"]`) as HTMLElement
      const made: Tile = {
        el: tile,
        top: part("top"),
        bottom: part("bottom"),
        flapTop: part("flap-top"),
        flapTopGlyph: part("flap-top-glyph"),
        flapTopShade: part("flap-top-shade"),
        flapBottom: part("flap-bottom"),
        flapBottomGlyph: part("flap-bottom-glyph"),
        flapBottomShade: part("flap-bottom-shade"),
        shown: before[i]?.shown ?? " ",
        queue: [],
        from: -1,
        startAt: 0,
      }
      made.top.textContent = made.bottom.textContent = made.shown
      made.flapTop.style.visibility = made.flapBottom.style.visibility = "hidden"
      made.el.style.color = made.el.style.textShadow = ""
      return made
    })
    begin(0, state.now + 0.25)
    setLive(true)
    return () => {
      // Hand the tiles back showing the first message.
      const first = settings.current.boards[0] || ""
      state.tiles.forEach((tile, i) => {
        tile.top.textContent = tile.bottom.textContent = first[i] || " "
        tile.flapTop.style.visibility = tile.flapBottom.style.visibility = "hidden"
        tile.el.style.color = tile.el.style.textShadow = ""
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, boards, rows, cols])

  useFrame(
    ref,
    (time) => {
      const state = engine.current
      const { boards: all, flipSpeed: rate, hold: stay, loop: again, color: flash } = settings.current
      state.now = time
      const each = 1 / clamp(rate, 2, 60)
      if (state.phase === "hold" && time >= state.until) begin((state.message + 1) % all.length, time)
      if (state.phase !== "flip") return
      let busy = false
      for (const tile of state.tiles) {
        if (tile.from < 0) {
          if (!tile.queue.length) continue
          busy = true
          if (time < tile.startAt) continue
          const next = tile.queue[0]
          tile.top.textContent = next
          tile.flapTopGlyph.textContent = tile.shown
          tile.flapBottomGlyph.textContent = next
          tile.el.style.color = flash
          tile.el.style.textShadow = `0 0 0.35em color-mix(in oklab, ${flash} 65%, transparent)`
          tile.from = time
        }
        busy = true
        const p = (time - tile.from) / each
        if (p >= 1) {
          tile.shown = tile.queue.shift() as string
          tile.bottom.textContent = tile.shown
          tile.flapTop.style.visibility = tile.flapBottom.style.visibility = "hidden"
          tile.from = -1
          tile.startAt = time
          if (!tile.queue.length) tile.el.style.color = tile.el.style.textShadow = ""
        } else if (p < 0.5) {
          const e = (p * 2) ** 2
          tile.flapBottom.style.visibility = "hidden"
          tile.flapTop.style.visibility = "visible"
          tile.flapTop.style.transform = `rotateX(${(-90 * e).toFixed(1)}deg)`
          tile.flapTopShade.style.opacity = (e * 0.45).toFixed(2)
        } else {
          const e = 1 - (1 - (p - 0.5) * 2) ** 2
          tile.flapTop.style.visibility = "hidden"
          tile.flapBottom.style.visibility = "visible"
          tile.flapBottom.style.transform = `rotateX(${(90 * (1 - e)).toFixed(1)}deg)`
          tile.flapBottomShade.style.opacity = ((1 - e) * 0.45).toFixed(2)
        }
      }
      if (busy) return
      if (all.length > 1 && (again || state.message < all.length - 1)) {
        state.phase = "hold"
        state.until = time + Math.max(stay, 0.2)
      } else state.phase = "rest"
    },
    !reduced
  )

  const first = boards[0]
  const cycling = !reduced && messages.length > 1
  const glyph = cn("absolute inset-x-0 grid h-[200%] place-items-center", live ? null : "motion-safe:opacity-0")
  const half = "absolute inset-x-0 h-1/2 overflow-hidden"
  const face = inverted ? "bg-foreground" : "bg-card"

  return (
    <div ref={ref} className={cn("w-full [container-type:inline-size]", className)}>
      <span className="sr-only" aria-live={cycling ? "polite" : undefined}>
        {messages[reduced ? 0 : Math.min(spoken, messages.length - 1)]}
      </span>
      <div
        aria-hidden="true"
        className="grid justify-center font-semibold leading-none tabular-nums"
        style={
          {
            "--fb-w": `min(${clamp(size, 12, 200)}px, calc((100cqw - ${(cols - 1) * GAP}px) / ${cols}))`,
            gridTemplateColumns: `repeat(${cols}, var(--fb-w))`,
            gridAutoRows: "calc(var(--fb-w) * 1.42)",
            gap: `${GAP + 1}px ${GAP}px`,
            fontSize: "calc(var(--fb-w) * 0.8)",
          } as React.CSSProperties
        }
      >
        {Array.from(first).map((char, i) => (
          <span
            key={i}
            data-tile=""
            className={cn(
              "relative block overflow-hidden rounded-[0.12em] border",
              inverted ? "border-foreground bg-foreground text-background" : "border-border bg-card text-card-foreground"
            )}
            style={{
              perspective: "calc(var(--fb-w) * 5)",
              boxShadow: "inset 0 0.04em 0 color-mix(in oklab, currentColor 14%, transparent), 0 0.08em 0.2em color-mix(in oklab, var(--foreground) 12%, transparent)",
            }}
          >
            <span className={cn(half, "top-0")}>
              <span data-part="top" className={cn(glyph, "top-0")}>
                {char}
              </span>
              <span className="absolute inset-0 bg-current opacity-[0.07]" />
            </span>
            <span className={cn(half, "bottom-0")}>
              <span data-part="bottom" className={cn(glyph, "bottom-0")}>
                {char}
              </span>
            </span>
            <span data-part="flap-top" className={cn(half, face, "invisible top-0 origin-bottom will-change-transform")}>
              <span data-part="flap-top-glyph" className={cn(glyph, "top-0")} />
              <span className="absolute inset-0 bg-current opacity-[0.07]" />
              <span data-part="flap-top-shade" className="absolute inset-0 opacity-0" style={{ background: SHADE }} />
            </span>
            <span data-part="flap-bottom" className={cn(half, face, "invisible bottom-0 origin-top will-change-transform")}>
              <span data-part="flap-bottom-glyph" className={cn(glyph, "bottom-0")} />
              <span data-part="flap-bottom-shade" className="absolute inset-0 opacity-0" style={{ background: SHADE }} />
            </span>
            <span className={cn("absolute inset-x-0 top-1/2 h-px -translate-y-1/2", inverted ? "bg-background opacity-60" : "bg-border")} />
          </span>
        ))}
      </div>
    </div>
  )
}
