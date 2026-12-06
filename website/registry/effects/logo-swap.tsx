"use client"

// designlang effects: Logo swap.
// Written for the library; no third-party code.
// A grid of customer logos with more logos than cells. Every so often one
// cell changes to a logo that is not showing: the tile turns over, the logo
// slides through, or it blurs across. The cells keep their size, so nothing
// around them shifts, and in time every logo has its turn.

import * as React from "react"

import { cn } from "@/lib/utils"

import { seeded, useInView, useReducedMotion } from "./lib/fx"

export type LogoSwapItem = {
  /** The company's name, read out once in a plain list. */
  name: string
  /** The logo itself: any element, usually an SVG and a word. */
  mark: React.ReactNode
}

export type LogoSwapProps = {
  /** Every logo. Give more than there are cells, so there is something to change to. */
  logos?: LogoSwapItem[]
  /** Columns on a wide container; fewer are used when it is narrow. */
  columns?: number
  /** Rows on a wide container. Columns times rows is the number of cells. */
  rows?: number
  /** Seconds between one change and the next. */
  interval?: number
  /** Seconds one change takes. */
  duration?: number
  /** How a cell changes: the tile turns over, the logo slides through, or it blurs across. */
  style?: "flip" | "slide" | "blur"
  /** Hold still while the pointer is over the grid. */
  pauseOnHover?: boolean
  /** Colour of the light on a cell that has just changed. Any CSS colour. */
  glow?: string
  /** A number that fixes the order of changes. */
  seed?: number
  /** A heading for the list screen readers get. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const DEFAULT_LOGOS: LogoSwapItem[] = ["Northgate", "Elm", "Harrow", "Quayside", "Tidewell", "Fernhill", "Orchard", "Kestrel"].map(
  (name) => ({ name, mark: <span className="text-base font-semibold tracking-tight">{name}</span> })
)

const TILE = "absolute inset-0 grid place-items-center overflow-hidden rounded-card border border-border bg-card bg-linear-to-b from-primary/12 to-transparent px-3 text-card-foreground"

function Cell({ logo, mode, duration, reduced, glow }: { logo: LogoSwapItem; mode: "flip" | "slide" | "blur"; duration: number; reduced: boolean; glow: string }) {
  // `from` is the logo the cell last settled on.
  const [from, setFrom] = React.useState(logo)
  const root = React.useRef<HTMLDivElement>(null)
  const oldTile = React.useRef<HTMLDivElement>(null)
  const newTile = React.useRef<HTMLDivElement>(null)
  const light = React.useRef<Animation | null>(null)
  React.useEffect(() => () => light.current?.cancel(), [])
  const still = reduced || duration <= 0
  const changing = !still && logo !== from

  useIsoEffect(() => {
    if (logo === from) return
    const a = oldTile.current
    const b = newTile.current
    if (still || !a || !b || typeof a.animate !== "function") {
      setFrom(logo)
      return
    }
    const ms = duration * 1000
    const made: Animation[] = []
    const inside = (tile: HTMLElement) => (tile.firstElementChild as HTMLElement) || tile
    if (mode === "flip") {
      const view = "perspective(520px)"
      made.push(
        a.animate([{ transform: `${view} rotateX(0deg)` }, { transform: `${view} rotateX(90deg)` }], {
          duration: ms / 2,
          easing: "cubic-bezier(0.5, 0, 0.9, 0.6)",
          fill: "both",
        }),
        b.animate(
          [
            { transform: `${view} rotateX(-90deg)` },
            { transform: `${view} rotateX(6deg)`, offset: 0.75 },
            { transform: `${view} rotateX(0deg)` },
          ],
          { duration: ms / 2, delay: ms / 2, easing: "cubic-bezier(0.15, 0.6, 0.3, 1)", fill: "both" }
        )
      )
    } else if (mode === "slide") {
      const ease = "cubic-bezier(0.6, 0, 0.2, 1)"
      made.push(
        inside(a).animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-130%)", opacity: 0 }], {
          duration: ms,
          easing: ease,
          fill: "both",
        }),
        inside(b).animate([{ transform: "translateY(130%)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], {
          duration: ms,
          easing: ease,
          fill: "both",
        })
      )
    } else {
      made.push(
        inside(a).animate(
          [
            { opacity: 1, filter: "blur(0px)", transform: "scale(1)" },
            { opacity: 0, filter: "blur(10px)", transform: "scale(0.94)" },
          ],
          { duration: ms * 0.6, easing: "ease-in", fill: "both" }
        ),
        inside(b).animate(
          [
            { opacity: 0, filter: "blur(10px)", transform: "scale(1.06)" },
            { opacity: 1, filter: "blur(0px)", transform: "scale(1)" },
          ],
          { duration: ms * 0.7, delay: ms * 0.3, easing: "ease-out", fill: "both" }
        )
      )
    }
    made[1].onfinish = () => setFrom(logo)
    // A light on the cell as the new logo arrives, fading after. It outlasts
    // the change itself, so it is kept apart from the animations above.
    if (root.current) {
      light.current?.cancel()
      light.current = (
        root.current.animate(
          [
            { boxShadow: `0 0 0 1px transparent, 0 0 0 0 transparent` },
            { boxShadow: `0 0 0 1px ${glow}, 0 0 26px -2px color-mix(in oklab, ${glow} 60%, transparent)`, offset: 0.3 },
            { boxShadow: `0 0 0 1px transparent, 0 0 0 0 transparent` },
          ],
          { duration: ms + 1400, delay: ms * 0.35, easing: "ease-out" }
        )
      )
    }
    return () => {
      for (const animation of made) {
        animation.onfinish = null
        animation.cancel()
      }
    }
  }, [logo, from, still, mode, duration, glow])

  // The old tile is hidden for a flip only while the new one faces us; for the
  // other styles the new tile sits over it with the same background.
  return (
    <div ref={root} className="relative h-20 rounded-card">
      <div ref={oldTile} className={cn(TILE, "[backface-visibility:hidden]")}>
        <div className="max-w-full min-w-0">{(still ? logo : from).mark}</div>
      </div>
      {changing ? (
        <div ref={newTile} className={cn(TILE, "[backface-visibility:hidden]", mode !== "flip" && "border-transparent bg-transparent")}>
          <div className="max-w-full min-w-0">{logo.mark}</div>
        </div>
      ) : null}
    </div>
  )
}

export function LogoSwap({
  logos = DEFAULT_LOGOS,
  columns = 4,
  rows = 2,
  interval = 1.6,
  duration = 0.7,
  style = "flip",
  pauseOnHover = true,
  glow = "var(--ring)",
  seed = 7,
  label = "Customers",
  className,
}: LogoSwapProps) {
  const grid = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(grid)
  const cols = Math.max(1, Math.round(columns))
  const cells = Math.min(cols * Math.max(1, Math.round(rows)), logos.length)
  const key = `${cells}/${logos.length}/${seed}`

  // Which logo each cell shows. It starts as the first ones, in order, on the
  // server and in the browser alike; the hidden ones wait in a queue.
  const [state, setState] = React.useState<{ key: string; shown: number[] }>({ key: "", shown: [] })
  const shown = state.key === key ? state.shown : Array.from({ length: cells }, (_, i) => i)
  const live = React.useRef({ shown, key })
  live.current = { shown, key }
  const hovering = React.useRef(false)

  React.useEffect(() => {
    if (reduced || !inView || logos.length <= cells || cells < 1) return
    const random = seeded(seed + cells * 31)
    let current = live.current.key === key ? live.current.shown.slice() : Array.from({ length: cells }, (_, i) => i)
    // The logos not showing, longest hidden first.
    const waiting = Array.from({ length: logos.length }, (_, i) => i).filter((i) => !current.includes(i))
    let last = -1
    const timer = window.setInterval(() => {
      if (document.hidden || (pauseOnHover && hovering.current)) return
      let cell = Math.floor(random() * cells)
      if (cell === last) cell = (cell + 1 + Math.floor(random() * Math.max(cells - 1, 1))) % cells
      if (cell === last) return
      last = cell
      const next = waiting.shift()
      if (next === undefined) return
      waiting.push(current[cell])
      current = current.slice()
      current[cell] = next
      setState({ key, shown: current })
    }, Math.max(interval, duration + 0.1, 0.3) * 1000)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, inView, key, cells, logos.length, interval, duration, pauseOnHover, seed])

  return (
    <div className={cn("w-full min-w-0", className)}>
      <ul className="sr-only" aria-label={label}>
        {logos.map((logo, i) => (
          <li key={i}>{logo.name}</li>
        ))}
      </ul>
      <div
        ref={grid}
        aria-hidden="true"
        className="grid gap-3"
        style={{ gridTemplateColumns: `repeat(auto-fill, minmax(max(8.5rem, calc((100% - ${(cols - 1) * 0.75}rem) / ${cols})), 1fr))` }}
        onPointerEnter={() => {
          hovering.current = true
        }}
        onPointerLeave={() => {
          hovering.current = false
        }}
      >
        {shown.map((index, cell) => (
          <Cell key={cell} logo={logos[index] || logos[0]} mode={style} duration={duration} reduced={reduced} glow={glow} />
        ))}
      </div>
    </div>
  )
}
