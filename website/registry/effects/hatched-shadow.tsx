"use client"

// designlang effects: Hatched shadow.
// Adapted from Magic UI (line-shadow-text.tsx), https://github.com/magicuidesign/magicui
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
// Changes: rewritten without the motion library and the global keyframes
// (colours from theme variables, repeating hatch with no seams, speed,
// spacing, offset and direction props, runs through the Web Animations API,
// stops off screen, still with reduced motion, one accessible name).
//
// A heading with a second copy of itself set just behind it, filled with
// fine diagonal lines instead of ink. The lines slide without end, so the
// shadow looks like it is being drawn all the time.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useInView, useReducedMotion } from "./lib/fx"

export type HatchedShadowProps = {
  text?: string
  /** Colour of the hatched lines. Any CSS colour. */
  color?: string
  /** How far the shadow sits from the letters, in em. */
  offset?: number
  /** Distance from one line to the next, in em. */
  gap?: number
  /** How much of each gap the line fills, from 0.1 to 0.9. */
  weight?: number
  /** Lines passing a second. 0 holds them still. */
  speed?: number
  /** Which corner the shadow falls towards. */
  direction?: "right" | "left"
  /** A soft glow in the line colour around the shadow. */
  glow?: boolean
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}

export function HatchedShadow({
  text = "Fully booked",
  color = "var(--ring)",
  offset = 0.07,
  gap = 0.07,
  weight = 0.4,
  speed = 2,
  direction = "right",
  glow = true,
  as: Tag = "span",
  className,
}: HatchedShadowProps) {
  const ref = React.useRef<HTMLElement>(null)
  const shadow = React.useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref)
  const side = direction === "left" ? -1 : 1
  const period = clamp(gap, 0.02, 0.5)
  const line = clamp(weight, 0.1, 0.9) * period
  // A square tile whose side is the line period times root two holds exactly
  // two periods of a 45 degree gradient, so the tiles meet with no seam.
  const tile = period * Math.SQRT2

  React.useEffect(() => {
    const el = shadow.current
    if (!el || reduced || !inView || speed <= 0) return
    const run = el.animate(
      [{ backgroundPosition: "0em 0em" }, { backgroundPosition: `${tile * side}em 0em` }],
      { duration: 1000 / speed, iterations: Infinity, easing: "linear" }
    )
    return () => run.cancel()
  }, [reduced, inView, speed, tile, side])

  return (
    <Tag ref={ref} className={cn("relative isolate inline-block", className)}>
      <span className="relative z-10">{text}</span>
      <span
        ref={shadow}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none"
        style={{
          transform: `translate(${offset * side}em, ${offset}em)`,
          backgroundImage: `repeating-linear-gradient(${45 * side}deg, ${color} 0 ${line}em, transparent ${line}em ${period}em)`,
          backgroundSize: `${tile}em ${tile}em`,
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          filter: glow ? `drop-shadow(0 0 0.16em color-mix(in oklab, ${color} 55%, transparent))` : undefined,
        }}
      >
        {text}
      </span>
    </Tag>
  )
}
