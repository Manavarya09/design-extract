// The furniture the slow, editorial motion demos share: a made-up shop,
// Halden, its goods and its journal, and the scene they are shown on. Demo
// content only; nothing a motion installs imports this.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, onFrame, prefersReducedMotion } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { photo } from "../../preview/photos"

export type Good = { id: string; name: string; note: string; price: string; picture: string }

export const GOODS: Good[] = [
  { id: "cup", name: "Stoneware cup", note: "Thrown by hand, ash glaze", price: "38", picture: "coffee-cup" },
  { id: "roast", name: "House roast", note: "Whole bean, 250g", price: "16", picture: "coffee-beans" },
  { id: "terrarium", name: "Glass terrarium", note: "Mouth-blown, with moss", price: "120", picture: "terrarium" },
  { id: "turntable", name: "Walnut turntable", note: "Belt drive, made to order", price: "640", picture: "turntable" },
  { id: "journal", name: "Field journal", note: "Cloth bound, 192 pages", price: "28", picture: "open-book" },
]

export const PLACES = [
  { id: "fjord", name: "The fjord road", note: "Six days, late October", picture: "fjord" },
  { id: "lake", name: "A lake before breakfast", note: "Mist until nine", picture: "misty-lake" },
  { id: "dune", name: "South, to the dunes", note: "Warm light, long shadows", picture: "dune" },
  { id: "pines", name: "First snow", note: "The pines above the house", picture: "snow-pines" },
]

/** A photograph that fills its frame. Decoration: the text beside it says what it is. */
export function Picture({ name, small, className }: { name: string; small?: boolean; className?: string }) {
  return <img src={photo(name, small)} alt="" draggable={false} decoding="async" className={cn("size-full object-cover", className)} />
}

/** A quiet text button, for "Replay" and the like. */
export const LINK_BTN = "inline-flex h-10 cursor-pointer items-center gap-2 rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/**
 * The page around a slow motion: forty rems wide, whatever it is shown in. On
 * a card on /library the root font size follows the card's width, so the same
 * scene fills the card without a transform.
 */
export function Scene({ thumb, children, className }: { thumb?: boolean; children: React.ReactNode; className?: string }) {
  if (thumb) {
    return (
      <div className="grid h-screen place-items-center overflow-hidden">
        <style>{`html{font-size:calc(100vw / 44)}`}</style>
        <div className={cn("w-[40rem]", className)}>{children}</div>
      </div>
    )
  }
  return (
    <div className="grid min-h-[36rem] content-center px-6 py-12">
      {/* On a narrow screen the scene keeps its proportions and gets smaller, rather than being squeezed. */}
      <style>{`@media (max-width:43rem){html{font-size:calc(100vw / 43)}}`}</style>
      <div className={cn("mx-auto w-full max-w-[40rem] min-w-0", className)}>{children}</div>
    </div>
  )
}

/**
 * For a motion that plays when the page arrives: shown once the page is live, and played again (taken away, then shown) each time `play`
 * goes up or replay() is called. `gap` is how long it stays away.
 */
export function useReplay(play: number | undefined, gap = 700): readonly [boolean, () => void] {
  const [show, setShow] = React.useState(false)
  const cancel = React.useRef<() => void>(() => {})
  // Shown as soon as the page is live, with no timer in between: a page left
  // in a background tab must not be found blank.
  React.useEffect(() => {
    setShow(true)
    return () => cancel.current()
  }, [])
  const replay = () => {
    cancel.current()
    setShow(false)
    cancel.current = after(gap, () => setShow(true))
  }
  usePlay(play, replay)
  return [show, replay] as const
}

/** Each time `play` goes up the panel is scrolled to its end, and the next time back to its top. */
export function usePlayScroll(play: number | undefined, panel: React.RefObject<HTMLElement | null>, ms = 2600) {
  const down = React.useRef(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  usePlay(play, () => {
    const el = panel.current
    if (!el) return
    stop.current?.()
    down.current = !down.current
    const from = el.scrollTop
    const to = down.current ? el.scrollHeight - el.clientHeight : 0
    if (prefersReducedMotion()) {
      el.scrollTop = to
      return
    }
    let t = 0
    stop.current = onFrame((dt) => {
      t = Math.min(t + dt / (ms / 1000), 1)
      el.scrollTop = from + (to - from) * (t * t * (3 - 2 * t))
      if (t >= 1) stop.current?.()
    })
  })
}

/** A scrolling panel with a tab stop, so the keyboard can scroll it. */
export const PANEL = "overflow-y-auto overscroll-contain rounded-card border border-border bg-card text-card-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
