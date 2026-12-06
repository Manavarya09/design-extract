"use client"

// designlang effects: Glitch.
// Adapted from Animata (glitch-text.tsx), https://github.com/codse/animata
//
// MIT License
// Copyright (c) Animata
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
// Changes: colours from theme variables, hard stepped jumps, a resting colour
// fringe, displaced bands during a burst, no blend mode (works on light pages),
// words may wrap, keyframes scoped to motion-safe, props renamed.

import * as React from "react"

import { cn } from "@/lib/utils"

export type GlitchTextProps = {
  text?: string
  /** How far the coloured copies jump, in hundredths of the letter size. */
  intensity?: number
  /** Seconds between one burst and the next. */
  duration?: number
  /** How much of the colour fringe shows between bursts, from 0 to 1. */
  fringe?: number
  /** Bands of the line slip sideways during a burst. */
  slices?: boolean
  /** Colour of the first copy. Any CSS colour. */
  color?: string
  /** Colour of the second copy. */
  secondColor?: string
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}

// The copies sit still for most of the cycle, then jump through a few hard
// positions. Distances come from --fx-x and --fx-y, set on the element.
const KEYFRAMES = `@media (prefers-reduced-motion: no-preference) {
@keyframes fx-glitch-text-a {
  0%, 78%, 100% { transform: translate(calc(var(--fx-x) * var(--fx-rest) * -1), 0); }
  80% { transform: translate(calc(var(--fx-x) * -1), calc(var(--fx-y) * -1)); }
  83% { transform: translate(calc(var(--fx-x) * 0.8), var(--fx-y)); }
  86% { transform: translate(calc(var(--fx-x) * -0.6), 0); }
  89% { transform: translate(calc(var(--fx-x) * 1.6), calc(var(--fx-y) * -1)); }
  92% { transform: translate(calc(var(--fx-x) * -0.3), var(--fx-y)); }
  95% { transform: translate(calc(var(--fx-x) * 0.5), 0); }
}
@keyframes fx-glitch-text-b {
  0%, 76%, 100% { transform: translate(calc(var(--fx-x) * var(--fx-rest)), 0); }
  78% { transform: translate(var(--fx-x), var(--fx-y)); }
  82% { transform: translate(calc(var(--fx-x) * -1), calc(var(--fx-y) * -1)); }
  85% { transform: translate(calc(var(--fx-x) * 0.8), 0); }
  88% { transform: translate(calc(var(--fx-x) * -1.4), var(--fx-y)); }
  91% { transform: translate(calc(var(--fx-x) * 0.4), calc(var(--fx-y) * -1)); }
  94% { transform: translate(calc(var(--fx-x) * -0.5), 0); }
}
@keyframes fx-glitch-text-band {
  0%, 79%, 100% { opacity: 0; transform: none; clip-path: inset(0 0 100% 0); }
  80% { opacity: 1; transform: translateX(calc(var(--fx-x) * 3)); clip-path: inset(12% 0 64% 0); }
  84% { opacity: 1; transform: translateX(calc(var(--fx-x) * -4)); clip-path: inset(58% 0 20% 0); }
  88% { opacity: 1; transform: translateX(calc(var(--fx-x) * 2.4)); clip-path: inset(34% 0 50% 0); }
  91% { opacity: 1; transform: translateX(calc(var(--fx-x) * -2)); clip-path: inset(72% 0 6% 0); }
  94% { opacity: 0; transform: none; clip-path: inset(0 0 100% 0); }
}
@keyframes fx-glitch-text-cut {
  0%, 79%, 100% { clip-path: polygon(0 0, 100% 0, 100% 0%, 0 0%, 0 0%, 100% 0%, 100% 100%, 0 100%); }
  80% { clip-path: polygon(0 0, 100% 0, 100% 12%, 0 12%, 0 36%, 100% 36%, 100% 100%, 0 100%); }
  84% { clip-path: polygon(0 0, 100% 0, 100% 58%, 0 58%, 0 80%, 100% 80%, 100% 100%, 0 100%); }
  88% { clip-path: polygon(0 0, 100% 0, 100% 34%, 0 34%, 0 50%, 100% 50%, 100% 100%, 0 100%); }
  91% { clip-path: polygon(0 0, 100% 0, 100% 72%, 0 72%, 0 94%, 100% 94%, 100% 100%, 0 100%); }
  94% { clip-path: polygon(0 0, 100% 0, 100% 0%, 0 0%, 0 0%, 100% 0%, 100% 100%, 0 100%); }
}
.fx-glitch-text-a { animation: fx-glitch-text-a var(--fx-time) steps(1, end) infinite; }
.fx-glitch-text-b { animation: fx-glitch-text-b var(--fx-time) steps(1, end) infinite; }
.fx-glitch-text-band { animation: fx-glitch-text-band var(--fx-time) steps(1, end) infinite; }
.fx-glitch-text-cut { animation: fx-glitch-text-cut var(--fx-time) steps(1, end) infinite; }
}`

export function GlitchText({
  text = "No more no-shows",
  intensity = 5,
  duration = 2.5,
  fringe = 0.5,
  slices = true,
  color = "var(--primary)",
  secondColor = "var(--ring)",
  as: Tag = "span",
  className,
}: GlitchTextProps) {
  const size = Math.max(intensity, 0) * 0.012
  const layer = "col-start-1 row-start-1 select-none"
  return (
    <Tag
      className={cn("relative inline-grid", className)}
      style={
        {
          "--fx-x": `${size}em`,
          "--fx-y": `${Math.max(size * 0.35, 0.008)}em`,
          "--fx-rest": Math.min(Math.max(fringe, 0), 1),
          "--fx-time": `${Math.max(duration, 0.3)}s`,
        } as React.CSSProperties
      }
    >
      <style>{KEYFRAMES}</style>
      <span
        aria-hidden="true"
        className={cn(layer, "fx-glitch-text-a")}
        style={{
          color,
          transform: `translate(calc(var(--fx-x) * var(--fx-rest) * -1), 0)`,
          textShadow: `-0.1em 0 0.4em color-mix(in oklab, ${color} 65%, transparent)`,
        }}
      >
        {text}
      </span>
      <span
        aria-hidden="true"
        className={cn(layer, "fx-glitch-text-b")}
        style={{
          color: secondColor,
          transform: `translate(calc(var(--fx-x) * var(--fx-rest)), 0)`,
          textShadow: `0.1em 0 0.4em color-mix(in oklab, ${secondColor} 40%, transparent)`,
        }}
      >
        {text}
      </span>
      <span className={cn(layer, "relative select-auto", slices && "fx-glitch-text-cut")}>{text}</span>
      {slices ? (
        <span aria-hidden="true" className={cn(layer, "fx-glitch-text-band relative opacity-0 motion-reduce:hidden")}>
          {text}
        </span>
      ) : null}
    </Tag>
  )
}
