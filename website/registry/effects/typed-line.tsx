"use client"

// designlang effects: Typed line.
// Written for the library; no third-party code.
// Types a phrase, holds it, deletes it and types the next, with a caret.
// The keystrokes are slightly uneven and rest after punctuation, the way a
// person types. The caret is lit and the newest letters glow before they
// cool. Room for the tallest phrase is kept, so nothing below moves.

import * as React from "react"

import { cn } from "@/lib/utils"

import { seeded, useInView, useReducedMotion } from "./lib/fx"

type Step = { phrase: number; count: number; mode: "typing" | "holding" | "deleting"; first: boolean }

// Whether the tab is showing, so the typing rests while nobody can see it.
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

const CARETS = {
  bar: "top-[0.14em] left-[0.03em] h-[0.95em] w-[max(2px,0.055em)] rounded-full",
  block: "top-[0.14em] left-[0.05em] h-[0.95em] w-[0.5em] rounded-[0.05em]",
  underscore: "top-[0.99em] left-[0.05em] h-[max(2px,0.07em)] w-[0.5em]",
}

export type TypedLineProps = {
  /** The phrases, typed one after another. When given, it is used instead of `text`. */
  phrases?: string[]
  /** The same phrases as one string, separated by a | character. */
  text?: string
  /** Characters typed a second, on average. */
  speed?: number
  /** Seconds a finished phrase stays before it is deleted. */
  hold?: number
  /** Start again after the last phrase. When off, the last phrase stays. */
  loop?: boolean
  /** The shape of the caret. */
  caret?: keyof typeof CARETS
  /** The colour of the caret, its glow and the newest letters. Any CSS colour. */
  caretColor?: string
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}

export function TypedLine({
  phrases,
  text = "book a visit in under a minute.|move an appointment without calling.|join the waiting list for an earlier slot.",
  speed = 16,
  hold = 1.8,
  loop = true,
  caret = "bar",
  caretColor = "var(--ring)",
  as: Tag = "span",
  className,
}: TypedLineProps) {
  const ref = React.useRef<HTMLElement>(null)
  const caretRef = React.useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref)
  const showing = useTabShowing()

  const source = phrases ? phrases.join("|") : text
  const list = React.useMemo(() => {
    const found = source.split("|").map((phrase) => phrase.trim()).filter(Boolean)
    return (found.length ? found : [""]).map((phrase) => Array.from(phrase))
  }, [source])

  // Starts with the first phrase already there: that is what the server sends.
  const [step, setStep] = React.useState<Step>({ phrase: 0, count: list[0].length, mode: "holding", first: true })
  React.useEffect(() => {
    setStep({ phrase: 0, count: list[0].length, mode: "holding", first: true })
  }, [list])

  const active = !reduced && inView && showing
  React.useEffect(() => {
    if (!active) return
    const letters = list[step.phrase] || []
    const key = 1000 / Math.max(speed, 1)
    let wait = 0
    let next: Step
    if (step.mode === "holding") {
      const last = step.phrase === list.length - 1
      if ((!loop && last && !step.first) || (!loop && list.length === 1)) return
      wait = (step.first ? Math.min(hold, 1) : hold) * 1000
      next = { ...step, mode: "deleting", first: false }
    } else if (step.mode === "deleting") {
      if (step.count <= 0) {
        // A short breath on the empty line before the next phrase.
        wait = 340
        next = { phrase: (step.phrase + 1) % list.length, count: 0, mode: "typing", first: false }
      } else {
        // Deleting is a held key: quick and even, after a slower first press.
        wait = step.count === letters.length ? key * 1.2 : key * 0.38
        next = { ...step, count: step.count - 1 }
      }
    } else if (step.count >= letters.length) {
      next = { ...step, mode: "holding" }
    } else {
      // Uneven keys, repeatable for a given place in a given phrase.
      const random = seeded(step.phrase * 131 + step.count * 17 + 7)
      const before = letters[step.count - 1] || ""
      wait = key * (0.55 + random() * 0.9)
      if (random() > 0.93) wait += key * 2
      if (".!?".includes(before) && before) wait += key * 6
      else if (",;:".includes(before) && before) wait += key * 3.5
      else if (before === " ") wait *= 0.8
      next = { ...step, count: step.count + 1 }
    }
    const timer = window.setTimeout(() => setStep(next), wait)
    return () => window.clearTimeout(timer)
  }, [active, step, list, speed, hold, loop])

  // The caret is steady while keys are going and blinks once they stop.
  const resting = step.mode === "holding"
  React.useEffect(() => {
    const el = caretRef.current
    if (!el || !active || !resting) return
    const blink = el.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0, offset: 0.55 }, { opacity: 0, offset: 0.92 }, { opacity: 1 }],
      { duration: 1100, iterations: Infinity, delay: 300 }
    )
    return () => blink.cancel()
  }, [active, resting])

  const shown = reduced ? { phrase: 0, count: list[0].length } : step
  const letters = list[Math.min(shown.phrase, list.length - 1)]
  const count = Math.min(shown.count, letters.length)
  // The last few letters typed are still warm from the caret.
  const warm = !reduced && step.mode === "typing" ? Math.min(count, 4) : 0
  const lit = `0 0 0.3em color-mix(in oklab, ${caretColor} 80%, transparent), 0 0 0.9em color-mix(in oklab, ${caretColor} 45%, transparent)`

  return (
    <Tag ref={ref} className={cn("grid", className)}>
      <span className="sr-only">{list.map((phrase) => phrase.join("")).join(" ")}</span>
      {/* Every phrase, unseen, in the same place: the tallest one sets the height. */}
      {list.map((phrase, i) => (
        <span key={i} aria-hidden="true" className="invisible col-start-1 row-start-1">
          {phrase.length ? phrase.join("") : "​"}
        </span>
      ))}
      {/* The whole phrase is laid out from the start, so words never jump to a new line as they grow. */}
      <span aria-hidden="true" className="col-start-1 row-start-1">
        <span>{letters.slice(0, count - warm).join("")}</span>
        {letters.slice(count - warm, count).map((char, i) => {
          const heat = [78, 56, 36, 18][warm - 1 - i]
          return (
            <span
              key={count - warm + i}
              style={{
                color: `color-mix(in oklab, ${caretColor} ${heat}%, currentColor)`,
                textShadow: `0 0 0.4em color-mix(in oklab, ${caretColor} ${heat * 0.7}%, transparent)`,
              }}
            >
              {char}
            </span>
          )
        })}
        <span className="relative">
          <span
            ref={caretRef}
            className={cn("absolute", CARETS[caret] || CARETS.bar)}
            style={{ background: caretColor, boxShadow: lit }}
          />
        </span>
        <span className="invisible">{letters.slice(count).join("")}</span>
      </span>
    </Tag>
  )
}
