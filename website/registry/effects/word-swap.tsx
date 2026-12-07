"use client"

// designlang effects: Word swap.
// Written for the library; no third-party code.
// One word in a sentence that changes every few seconds. The old word leaves
// and the new one arrives letter by letter, and the gap it sits in changes
// width smoothly, so the rest of the sentence slides along instead of jumping.

import * as React from "react"

import { cn } from "@/lib/utils"

import { prefersReducedMotion, useInView, useReducedMotion } from "./lib/fx"

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

type Manner = "roll" | "flip" | "blur"

// Whether the tab is showing, so the words rest while nobody can see them.
function useTabShowing() {
  const [showing, setShowing] = React.useState(true)
  React.useEffect(() => {
    const update = () => setShowing(!document.hidden)
    update()
    document.addEventListener("visibilitychange", update)
    return () => document.removeEventListener("visibilitychange", update)
  }, [])
  return showing
}

// Where a letter is when it is away: `side` is 1 below the line (or, for a
// leaving letter going up, -1 above it).
function away(manner: Manner, side: number): Keyframe {
  if (manner === "flip")
    return { opacity: 0, transform: `perspective(12em) translateY(${side * 45}%) rotateX(${side * -88}deg)` }
  if (manner === "blur") return { opacity: 0, filter: "blur(0.3em)", transform: `translateY(${side * 18}%) scale(0.94)` }
  return { opacity: 1, transform: `translateY(${side * 125}%)` }
}

function home(manner: Manner): Keyframe {
  if (manner === "flip") return { opacity: 1, transform: "perspective(12em) translateY(0%) rotateX(0deg)" }
  if (manner === "blur") return { opacity: 1, filter: "blur(0)", transform: "translateY(0%) scale(1)" }
  return { opacity: 1, transform: "translateY(0%)" }
}

export type WordSwapProps = {
  /** The words, shown in turn. When given, it is used instead of `text`. Each stays on one line. */
  words?: string[]
  /** The same words as one string, separated by a | character. */
  text?: string
  /** Seconds each word stays. */
  interval?: number
  /** How the letters change: rolled through the line, flipped over, or blurred across. */
  style?: Manner
  /** The way the letters travel. */
  direction?: "up" | "down"
  /** Set the changing word on a glowing chip filled with the accent. */
  highlight?: boolean
  /** The element to render. Inline by default, to sit inside a sentence. */
  as?: React.ElementType
  className?: string
}

export function WordSwap({
  words,
  text = "reminders|confirmations|follow-ups|recalls",
  interval = 2.4,
  style = "roll",
  direction = "up",
  highlight = true,
  as: Tag = "span",
  className,
}: WordSwapProps) {
  const ref = React.useRef<HTMLElement>(null)
  const inner = React.useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref)
  const showing = useTabShowing()

  const source = words ? words.join("|") : text
  const list = React.useMemo(() => source.split("|").map((word) => word.trim()).filter(Boolean), [source])

  const [turn, setTurn] = React.useState({ index: 0, previous: -1, tick: 0 })
  React.useEffect(() => {
    setTurn({ index: 0, previous: -1, tick: 0 })
  }, [list])

  const active = !reduced && inView && showing && list.length > 1
  React.useEffect(() => {
    if (!active) return
    const timer = window.setTimeout(
      () => setTurn((now) => ({ index: (now.index + 1) % list.length, previous: now.index, tick: now.tick + 1 })),
      Math.max(interval, 0.9) * 1000
    )
    return () => window.clearTimeout(timer)
  }, [active, turn.tick, interval, list])

  // Each swap: the gap goes from the old word's width to the new one's while
  // the old letters leave and the new ones land, each a beat after the last.
  useIsoEffect(() => {
    const el = inner.current
    if (!el || !turn.tick || prefersReducedMotion()) return
    const incoming = el.querySelector<HTMLElement>("[data-fx-in]")
    const outgoing = el.querySelector<HTMLElement>("[data-fx-out]")
    if (!incoming) return
    const to = incoming.getBoundingClientRect().width
    const from = outgoing ? outgoing.getBoundingClientRect().width : to
    const arriving = Array.from(incoming.children)
    const leaving = outgoing ? Array.from(outgoing.children) : []
    const beat = Math.min(26, 240 / Math.max(arriving.length, leaving.length, 1))
    const side = direction === "down" ? -1 : 1
    const running: Animation[] = []
    leaving.forEach((letter, i) =>
      running.push(
        letter.animate([home(style), away(style, -side)], {
          duration: 360,
          delay: i * beat,
          easing: "cubic-bezier(0.5, 0, 0.85, 0.35)",
          fill: "both",
        })
      )
    )
    arriving.forEach((letter, i) =>
      running.push(
        letter.animate([away(style, side), home(style)], {
          duration: 640,
          delay: 120 + i * beat,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "backwards",
        })
      )
    )
    running.push(
      el.animate([{ width: `${from}px` }, { width: `${to}px` }], {
        duration: 560 + Math.max(arriving.length, leaving.length) * beat * 0.5,
        easing: "cubic-bezier(0.6, 0, 0.15, 1)",
      })
    )
    return () => running.forEach((animation) => animation.cancel())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn.tick])

  const current = list[Math.min(turn.index, list.length - 1)] || ""
  const previous = !reduced && turn.previous >= 0 ? list[turn.previous] : undefined
  const letters = (word: string) =>
    Array.from(word).map((char, i) => (
      <span key={i} className="inline-block">
        {char === " " ? " " : char}
      </span>
    ))

  return (
    <Tag
      ref={ref}
      className={cn(
        // The padding gives descenders room inside the mask; the margin takes it back.
        "-my-[0.14em] inline-block overflow-clip py-[0.14em] align-baseline whitespace-nowrap",
        highlight && "rounded-[0.18em] bg-primary px-[0.24em] text-primary-foreground",
        className
      )}
      style={
        highlight
          ? {
              // A sheen across the chip, a lit top edge and a glow under it.
              backgroundImage:
                "linear-gradient(165deg, color-mix(in oklab, var(--primary) 78%, var(--primary-foreground)), var(--primary) 55%, color-mix(in oklab, var(--primary) 82%, var(--background)))",
              boxShadow:
                "inset 0 0.04em 0 color-mix(in oklab, var(--primary-foreground) 35%, transparent), 0 0.18em 0.9em -0.1em color-mix(in oklab, var(--primary) 70%, transparent), 0 0 0 1px color-mix(in oklab, var(--ring) 30%, transparent)"
            }
          : undefined
      }
    >
      {/* One steady word for screen readers, so the sentence reads the same every time. */}
      <span className="sr-only">{list[0] || ""}</span>
      <span ref={inner} aria-hidden="true" className="relative inline-block">
        <span key={`in-${turn.tick}`} data-fx-in="" className="inline-block">
          {letters(current)}
        </span>
        {previous !== undefined ? (
          <span key={`out-${turn.tick}`} data-fx-out="" className="absolute top-0 left-0">
            {letters(previous)}
          </span>
        ) : null}
      </span>
    </Tag>
  )
}
