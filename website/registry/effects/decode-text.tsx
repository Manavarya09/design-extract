"use client"

// designlang effects: Decode.
// Written for the library; no third-party code.
// A line that starts as random characters and settles into the real text,
// one character at a time. Each character keeps the width of the letter it
// will become, so the line does not shift while it settles.

import * as React from "react"

import { cn } from "@/lib/utils"

import { seeded, useFrame, useInView, useReducedMotion } from "./lib/fx"

const SETS = {
  letters: "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghkmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "#%&/\\<>=+*?!$",
  blocks: "░▒▓█▚▞",
}

export type DecodeTextProps = {
  text?: string
  /** Seconds from the first character settling to the last. */
  duration?: number
  /** How many times a second an unsettled character changes. */
  rate?: number
  /** What the unsettled characters are drawn from. */
  glyphs?: keyof typeof SETS
  /** Where settling starts. */
  from?: "start" | "end" | "centre" | "scattered"
  /** When it runs: as soon as it is on screen, or each time it is pointed at. */
  trigger?: "view" | "hover"
  /** Colour of the characters that have not settled yet. Any CSS colour. */
  color?: string
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}

export function DecodeText({
  text = "Every booking, confirmed",
  duration = 1.4,
  rate = 24,
  glyphs = "letters",
  from = "start",
  trigger = "view",
  color = "var(--muted-foreground)",
  as: Tag = "span",
  className,
}: DecodeTextProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const chars = React.useMemo(() => Array.from(text), [text])
  // The moment each character settles, from 0 to 1.
  const order = React.useMemo(() => {
    const n = Math.max(chars.length - 1, 1)
    const random = seeded(chars.length * 7 + 3)
    return chars.map((_, i) => {
      if (from === "end") return 1 - i / n
      if (from === "centre") return Math.abs(i - n / 2) / (n / 2)
      if (from === "scattered") return random()
      return i / n
    })
  }, [chars, from])

  const [shown, setShown] = React.useState<string[] | null>(null)
  const [playing, setPlaying] = React.useState(false)
  const started = React.useRef(0)
  const lastSwap = React.useRef(-1)

  const play = React.useCallback(() => {
    started.current = 0
    lastSwap.current = -1
    setPlaying(true)
  }, [])

  React.useEffect(() => {
    if (!reduced && trigger === "view" && inView) play()
  }, [reduced, trigger, inView, play])

  useFrame(
    ref,
    (time) => {
      if (!started.current) started.current = time
      const elapsed = time - started.current
      // A short run of pure noise before the first character settles.
      const progress = (elapsed - 0.25) / Math.max(duration, 0.05)
      if (progress >= 1) {
        setShown(null)
        setPlaying(false)
        return
      }
      const swap = Math.floor(elapsed * rate)
      if (swap === lastSwap.current) return
      lastSwap.current = swap
      const set = SETS[glyphs] || SETS.letters
      setShown(
        chars.map((char, i) =>
          char === " " || order[i] <= progress ? char : set[Math.floor(Math.random() * set.length)]
        )
      )
    },
    playing && !reduced
  )

  // Characters grouped into words, so a line only breaks between words.
  const words = React.useMemo(() => {
    let at = 0
    return text.split(" ").map((word) => {
      const letters = Array.from(word)
      const start = at
      at += letters.length + 1
      return { letters, start }
    })
  }, [text])

  return (
    <Tag
      ref={ref}
      className={cn("inline-block", className)}
      onPointerEnter={trigger === "hover" && !reduced ? play : undefined}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map(({ letters, start }, w) => (
          <React.Fragment key={w}>
            {w > 0 ? " " : null}
            <span className="inline-block whitespace-nowrap">
              {letters.map((char, c) => {
                const now = shown ? shown[start + c] : char
                const settled = now === char
                return (
                  <span key={c} className="relative inline-block">
                    <span className={settled ? undefined : "invisible"}>{char}</span>
                    {settled ? null : (
                      <span className="absolute inset-0 text-center" style={{ color }}>
                        {now}
                      </span>
                    )}
                  </span>
                )
              })}
            </span>
          </React.Fragment>
        ))}
      </span>
    </Tag>
  )
}
