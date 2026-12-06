"use client"

// designlang effects: Weight wave.
// Written for the library; no third-party code.
// Letters get heavier, and take a second colour with a soft glow, the nearer
// they are to the pointer, and ease back when it leaves. When nobody is pointing, a slow swell of weight travels along
// the line by itself. Needs a variable font for a smooth change; with a
// fixed-weight font the letters step between the weights it has.
//
// Keeping the line still: every letter is an inline-block whose width is
// measured once at the heaviest weight and then fixed (in em, so it follows
// the font size). A letter that gets heavier fills its own box and never
// pushes its neighbours, so nothing reflows. The cost is that the line is
// set a little wider than usual and loses kerning between letters, which is
// why this is for a short heading, not for body text.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type WeightWaveProps = {
  text?: string
  /** Weight of a letter at rest, 100 to 900. */
  minWeight?: number
  /** Weight of a letter right under the pointer, 100 to 900. */
  maxWeight?: number
  /** How far from the pointer, in px, a letter still gains weight. */
  reach?: number
  /** Whether a swell travels along the line while nobody is pointing. */
  idle?: boolean
  /** Speed of that swell; 1 is about nine letters a second. */
  speed?: number
  /** Extra size of the heaviest letter, as a fraction: 0.1 is ten percent larger. */
  scale?: number
  /** Colour the heavy letters take, with a soft glow of the same colour. Any CSS colour. */
  color?: string
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}

const smooth = (t: number) => t * t * (3 - 2 * t)
const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function WeightWave({
  text = "Fewer missed appointments",
  minWeight = 300,
  maxWeight = 800,
  reach = 160,
  idle = true,
  speed = 1,
  scale = 0,
  color = "var(--ring)",
  as: Tag = "span",
  className,
}: WeightWaveProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const light = clamp(Math.min(minWeight, maxWeight), 1, 1000)
  const heavy = clamp(Math.max(minWeight, maxWeight), 1, 1000)

  // Letters grouped into words, so a line only breaks between words.
  const words = React.useMemo(() => text.split(/\s+/).filter(Boolean).map((word) => Array.from(word)), [text])

  const live = React.useRef({
    letters: [] as HTMLElement[],
    value: new Float32Array(0),
    shown: new Float32Array(0),
    x: new Float32Array(0),
    y: new Float32Array(0),
    px: 0,
    py: 0,
    near: false,
    calm: 1,
  })

  // Fix each letter's width at the heaviest weight, and note where it sits.
  useIsoEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const state = live.current
    const letters = Array.from(el.querySelectorAll<HTMLElement>("[data-letter]"))
    state.letters = letters
    state.value = new Float32Array(letters.length)
    state.shown = new Float32Array(letters.length).fill(-1)
    state.x = new Float32Array(letters.length)
    state.y = new Float32Array(letters.length)

    const place = () => {
      const box = el.getBoundingClientRect()
      letters.forEach((letter, i) => {
        const r = letter.getBoundingClientRect()
        state.x[i] = r.left + r.width / 2 - box.left
        state.y[i] = r.top + r.height / 2 - box.top
      })
    }
    const measure = () => {
      const size = parseFloat(getComputedStyle(el).fontSize) || 16
      for (const letter of letters) {
        letter.style.width = ""
        letter.style.transform = ""
        letter.style.fontWeight = String(heavy)
      }
      const widths = letters.map((letter) => letter.getBoundingClientRect().width)
      letters.forEach((letter, i) => {
        letter.style.width = `${(widths[i] / size + 0.004).toFixed(4)}em`
        letter.style.fontWeight = String(Math.round(light + (heavy - light) * state.value[i]))
      })
      state.shown.fill(-1)
      place()
    }
    measure()
    let alive = true
    document.fonts?.ready.then(() => alive && measure())
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place)
    resize?.observe(el)

    const move = (event: PointerEvent) => {
      const box = el.getBoundingClientRect()
      state.px = event.clientX - box.left
      state.py = event.clientY - box.top
      state.near =
        state.px > -reach && state.py > -reach && state.px < box.width + reach && state.py < box.height + reach
    }
    const away = () => {
      state.near = false
    }
    const lift = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") state.near = false
    }
    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("pointerup", lift, { passive: true })
    window.addEventListener("pointercancel", away, { passive: true })
    document.documentElement.addEventListener("pointerleave", away)
    return () => {
      alive = false
      resize?.disconnect()
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", lift)
      window.removeEventListener("pointercancel", away)
      document.documentElement.removeEventListener("pointerleave", away)
      for (const letter of letters) {
        letter.style.width = ""
        letter.style.transform = ""
        letter.style.fontWeight = ""
        letter.style.color = ""
        letter.style.textShadow = ""
      }
      state.letters = []
    }
  }, [text, light, heavy, reach, reduced])

  useFrame(
    ref,
    (time, delta) => {
      const state = live.current
      const n = state.letters.length
      if (!n) return
      const ease = 1 - Math.exp(-delta * 9)
      // The idle swell fades out while the pointer is near and back in after.
      state.calm += ((state.near ? 0 : 1) - state.calm) * (1 - Math.exp(-delta * 3))
      const band = Math.max(3, n * 0.2)
      const crest = ((time * speed * 9) % (n + band * 2)) - band
      for (let i = 0; i < n; i++) {
        let target = 0
        if (state.near) {
          const d = Math.hypot(state.x[i] - state.px, state.y[i] - state.py)
          target = smooth(clamp(1 - d / Math.max(reach, 1)))
        }
        if (idle && state.calm > 0.01) {
          target = Math.max(target, smooth(clamp(1 - Math.abs(i - crest) / band)) * 0.85 * state.calm)
        }
        const value = (state.value[i] += (target - state.value[i]) * ease)
        if (Math.abs(value - state.shown[i]) < 0.004) continue
        state.shown[i] = value
        const letter = state.letters[i]
        letter.style.fontWeight = String(Math.round(light + (heavy - light) * value))
        letter.style.transform = scale ? `scale(${(1 + scale * value).toFixed(3)})` : ""
        const lit = Math.round(value * 100)
        letter.style.color = lit > 1 ? `color-mix(in oklab, ${color} ${lit}%, currentColor)` : ""
        letter.style.textShadow = lit > 4 ? `0 0 0.45em color-mix(in oklab, ${color} ${Math.round(lit * 0.6)}%, transparent)` : ""
      }
    },
    !reduced
  )

  return (
    <Tag ref={ref} className={cn("inline-block max-w-full", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((letters, w) => (
          <React.Fragment key={w}>
            {w > 0 ? " " : null}
            <span className="inline-block whitespace-nowrap">
              {letters.map((char, c) => (
                <span key={c} data-letter="" className="inline-block origin-bottom text-center will-change-transform">
                  {char}
                </span>
              ))}
            </span>
          </React.Fragment>
        ))}
      </span>
    </Tag>
  )
}
