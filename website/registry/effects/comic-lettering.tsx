"use client"

// designlang effects: Comic lettering.
// Adapted from Magic UI (comic-text.tsx), https://github.com/magicuidesign/magicui
//
// MIT License
// Copyright (c) Magic UI
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
//
// Changes: colours from theme variables; motion library and the named display
// font list dropped; letters land one at a time, each with its own tilt;
// the dots drift; replays on hover or a timer; stops off screen; reduced
// motion; one accessible name).
//
// Comic-book lettering: heavy slanted capitals filled with halftone dots,
// with a thick outline and a hard shadow. The letters punch in one after
// another, overshoot and settle, and the dots keep sliding through them.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, seeded, useInView, useReducedMotion } from "./lib/fx"

export type ComicLetteringProps = {
  text?: string
  /** Colour the letters are filled with. Any CSS colour. */
  color?: string
  /** Colour of the halftone dots. */
  dotColor?: string
  /** Colour of the outline round each letter. */
  outline?: string
  /** Colour of the hard shadow. */
  shadow?: string
  /** Distance from one dot to the next, in em. */
  dot?: number
  /** Slant of the whole line, in degrees. */
  skew?: number
  /** How unevenly the letters sit, in degrees of tilt. 0 sets them straight. */
  tilt?: number
  /** How far the hard shadow falls, in em. */
  depth?: number
  /** Seconds between one letter landing and the next. */
  stagger?: number
  /** Keep the dots sliding through the letters. */
  drift?: boolean
  /** Seconds between automatic runs. 0 runs once when it comes on screen, then only when pointed at. */
  repeat?: number
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}

const POP = "cubic-bezier(0.175, 0.885, 0.32, 1.275)"

export function ComicLettering({
  text = "Slot filled",
  color = "var(--ring)",
  dotColor = "var(--primary)",
  outline = "var(--foreground)",
  shadow = "var(--primary)",
  dot = 0.1,
  skew = -8,
  tilt = 4,
  depth = 0.07,
  stagger = 0.06,
  drift = true,
  repeat = 0,
  as: Tag = "span",
  className,
}: ComicLetteringProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref, { amount: 0.3 })
  const letters = React.useRef<(HTMLSpanElement | null)[]>([])
  const running = React.useRef<Animation[]>([])
  const busyUntil = React.useRef(0)
  const [landed, setLanded] = React.useState(false)

  // Letters grouped into words, so a line only breaks between words. Each
  // letter gets a tilt and a small rise of its own, the same on every render.
  const words = React.useMemo(() => {
    const random = seeded(text.length * 13 + 5)
    let at = 0
    return text.split(" ").filter(Boolean).map((word) =>
      Array.from(word).map((char) => ({ char, index: at++, turn: random() * 2 - 1, rise: random() * 2 - 1 }))
    )
  }, [text])
  const total = words.reduce((sum, word) => sum + word.length, 0)
  const rest = (turn: number, rise: number) =>
    tilt ? `translateY(${(rise * tilt * 0.008).toFixed(3)}em) rotate(${(turn * tilt).toFixed(2)}deg)` : "none"

  const play = React.useCallback(() => {
    const now = performance.now()
    if (now < busyUntil.current) return
    const gap = Math.max(stagger, 0) * 1000
    running.current = []
    for (const word of words) {
      for (const { index, turn, rise } of word) {
        const node = letters.current[index]
        if (!node || typeof node.animate !== "function") continue
        const home = rest(turn, rise)
        running.current.push(
          node.animate(
            [
              { opacity: 0, transform: `translateY(0.45em) scale(0.2) rotate(${(turn * 28 - 8).toFixed(1)}deg)`, easing: POP },
              { opacity: 1, transform: home },
            ],
            { duration: 520, delay: index * gap, fill: "backwards" }
          )
        )
      }
    }
    busyUntil.current = now + 520 + total * gap
    setLanded(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, total, stagger, tilt])

  React.useEffect(() => {
    if (reduced || !inView) return
    const first = window.setTimeout(play, 120)
    const again = repeat > 0 ? window.setInterval(() => { if (!document.hidden) play() }, Math.max(repeat, 0.8) * 1000) : 0
    return () => {
      window.clearTimeout(first)
      if (again) window.clearInterval(again)
    }
  }, [reduced, inView, repeat, play])

  React.useEffect(
    () => () => {
      for (const run of running.current) run.cancel()
      busyUntil.current = 0
    },
    [play, reduced]
  )

  const size = clamp(dot, 0.04, 0.4)
  const fall = Math.max(depth, 0)
  // The outline is a second copy of the letter behind the filled one, drawn
  // solid with a thick stroke. A stroke on the filled copy itself would show
  // the seams where a font builds a letter from overlapping shapes.
  const edge: React.CSSProperties = { color: outline, WebkitTextStroke: `0.1em ${outline}` }
  const ink: React.CSSProperties = {
    backgroundColor: color,
    backgroundImage: `radial-gradient(circle at 50% 50%, ${dotColor} 0, ${dotColor} 27%, transparent 31%)`,
    backgroundSize: `${size}em ${size}em`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
    animationName: drift && !reduced ? "fx-comic-lettering-drift" : undefined,
    animationDuration: "1.6s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
    animationPlayState: inView ? "running" : "paused",
    ["--fx-comic-step" as string]: `${size}em`,
  }

  return (
    <Tag ref={ref} className={cn("inline-block font-black uppercase", className)} onPointerEnter={reduced ? undefined : play}>
      <style>{`@media (prefers-reduced-motion: no-preference){@keyframes fx-comic-lettering-drift{to{background-position:var(--fx-comic-step) var(--fx-comic-step)}}}`}</style>
      <span className="sr-only">{text}</span>
      <span
        aria-hidden="true"
        className="inline-block select-none"
        style={{
          transform: `skewX(${skew}deg)`,
          filter: `drop-shadow(${fall}em ${fall}em 0 ${shadow}) drop-shadow(0 0 0.45em color-mix(in oklab, ${shadow} 45%, transparent))`,
        }}
      >
        {words.map((word, w) => (
          <React.Fragment key={w}>
            {w > 0 ? " " : null}
            <span className="inline-block whitespace-nowrap">
              {word.map(({ char, index, turn, rise }) => (
                <span
                  key={index}
                  ref={(node) => {
                    letters.current[index] = node
                  }}
                  className={cn("relative inline-block", landed ? undefined : "motion-safe:opacity-0")}
                  style={{ transform: rest(turn, rise) }}
                >
                  <span className="inline-block px-[0.04em]" style={edge}>
                    {char}
                  </span>
                  <span className="absolute inset-0 px-[0.04em]" style={ink}>
                    {char}
                  </span>
                </span>
              ))}
            </span>
          </React.Fragment>
        ))}
      </span>
    </Tag>
  )
}
