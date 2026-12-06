"use client"

// designlang effects: Letter cradle.
// Adapted from Kokonut UI (cradle-text.tsx), https://github.com/kokonut-labs/kokonutui
//
// MIT License
// Copyright (c) 2025 kokonutUI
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
// Changes: colours from theme variables, a lit rail and a glow on each knock,
// a repeat interval, swing time as a prop, the kit's frame loop (pauses off
// screen), reduced motion hangs still, type scales to the length of the line.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type LetterCradleProps = {
  /** The line hung from the rail. One line. */
  text?: string
  /** How much speed a knock keeps, 0 to 1. Steel is about 0.95. */
  bounce?: number
  /** Seconds one full swing takes. */
  period?: number
  /** Lift an end letter and let it go when the line comes on screen. */
  intro?: boolean
  /** Seconds at rest before an end letter is lifted again. 0 never repeats. */
  repeat?: number
  /** Colour of the letters. Any CSS colour. */
  color?: string
  /** Colour of the rail, the threads and their pins. */
  railColor?: string
  /** Colour a letter flashes when it is knocked. */
  glowColor?: string
  className?: string
}

const SUBSTEPS = 8
const ITERATIONS = 3
// Air drag, per second; the last small sway is damped harder so the row
// comes to rest in seconds.
const DRAG = 0.3
const SETTLE_DRAG = 1.6
const SETTLE_BELOW = 0.02
const MAX_ANGLE = 1.15
const SWEEP_PUSH = 0.22
const MAX_SWEEP = 900
const TAP_ANGLE = 0.38
const LIFT_ANGLE = 0.62
const LIFT_TIME = 0.52
const REST = 0.0004

type Bob = {
  el: HTMLElement
  left: number
  right: number
  center: number
  top: number
  bottom: number
  boxLeft: number
  boxTop: number
  /** Space to the next letter at rest; they collide when it closes. */
  gap: number
  phi: number
  omega: number
  held: boolean
  glow: number
}

const easeOut = (t: number) => 1 - (1 - t) ** 4

export function LetterCradle({
  text = "Momentum",
  bounce = 0.97,
  period = 0.72,
  intro = true,
  repeat = 3,
  color = "var(--foreground)",
  railColor = "var(--primary)",
  glowColor = "var(--ring)",
  className,
}: LetterCradleProps) {
  const stageRef = React.useRef<HTMLDivElement>(null)
  const lettersRef = React.useRef<HTMLSpanElement>(null)
  const railRef = React.useRef<HTMLSpanElement>(null)
  const tick = React.useRef<((dt: number) => void) | null>(null)
  const reduced = useReducedMotion()
  const chars = Array.from(text)
  const live = React.useRef({ bounce, period, intro, repeat, glowColor })
  live.current = { bounce, period, intro, repeat, glowColor }

  React.useEffect(() => {
    const stage = stageRef.current
    const lettersEl = lettersRef.current
    const rail = railRef.current
    const ink = document.createElement("canvas").getContext("2d")
    if (!(stage && lettersEl && rail && ink)) return
    const spans = Array.from(lettersEl.querySelectorAll<HTMLElement>("[data-letter]"))

    let bobs: Bob[] = []
    let railY = 0
    let radius = 1
    let clock = 0
    let idle = 0
    let greeted = false
    let side = 0
    let pull: { bob: Bob; start: number; to: number } | null = null
    let hand: { id: number; bob: Bob; startX: number; moved: boolean; prev: number; prevTime: number; spin: number } | null = null
    let sweep: { x: number; t: number; over: Bob | null } | null = null
    const w0 = () => (2 * Math.PI) / Math.max(live.current.period, 0.2)

    const measure = () => {
      const stageBox = stage.getBoundingClientRect()
      const probe = lettersEl.lastElementChild as HTMLElement
      const baseline = probe.getBoundingClientRect().bottom - stageBox.top
      const style = getComputedStyle(lettersEl)
      const em = Number.parseFloat(style.fontSize)
      ink.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      railY = rail.getBoundingClientRect().top - stageBox.top + 1
      radius = Math.max(baseline - em * 0.35 - railY, 1)
      bobs = spans.map((el) => {
        el.style.transform = ""
        const box = el.getBoundingClientRect()
        const m = ink.measureText(el.dataset.letter ?? "")
        const boxLeft = box.left - stageBox.left
        const left = boxLeft - m.actualBoundingBoxLeft
        const right = boxLeft + m.actualBoundingBoxRight
        const top = baseline - m.actualBoundingBoxAscent
        const center = (left + right) / 2
        // The thread runs from the rail to the top of the ink.
        const thread = el.firstElementChild as HTMLElement
        thread.style.left = `${center - boxLeft - 0.5}px`
        thread.style.top = `${railY - (box.top - stageBox.top)}px`
        thread.style.height = `${Math.max(top - railY - em * 0.04, 0)}px`
        return { el, left, right, center, top, bottom: baseline + m.actualBoundingBoxDescent, boxLeft, boxTop: box.top - stageBox.top, gap: 0, phi: 0, omega: 0, held: false, glow: 0 }
      })
      for (let i = 0; i + 1 < bobs.length; i++) bobs[i].gap = Math.max(bobs[i + 1].left - bobs[i].right, 0)
      pull = null
      hand = null
    }

    const draw = () => {
      for (const bob of bobs) {
        const lit = bob.glow > 0.02
        bob.el.style.textShadow = lit
          ? `0 0 ${(0.08 + bob.glow * 0.3).toFixed(3)}em color-mix(in oklab, ${live.current.glowColor} ${Math.round(clamp(bob.glow) * 90)}%, transparent)`
          : ""
        if (bob.phi === 0) {
          bob.el.style.transform = ""
          continue
        }
        const px = bob.center - bob.boxLeft
        const py = railY - bob.boxTop
        // Swinging right turns the letter counter-clockwise about the rail.
        bob.el.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) rotate(${(-bob.phi).toFixed(4)}rad) translate3d(${(-px).toFixed(2)}px, ${(-py).toFixed(2)}px, 0)`
      }
    }

    const energy = () => bobs.reduce((e, b) => e + (b.omega / w0()) ** 2 + 2 * (1 - Math.cos(b.phi)), 0)

    /** Separate two letters that overlap and bounce them if they are closing. */
    const collide = (a: Bob, b: Bob) => {
      const xa = radius * Math.sin(a.phi)
      const xb = radius * Math.sin(b.phi)
      const depth = xa - xb - a.gap
      const wa = a.held ? 0 : 1
      const wb = b.held ? 0 : 1
      if (depth <= 0 || wa + wb === 0) return
      const share = depth / (wa + wb)
      a.phi = Math.asin(clamp((xa - wa * share) / radius, -1, 1))
      b.phi = Math.asin(clamp((xb + wb * share) / radius, -1, 1))
      const ca = Math.max(Math.cos(a.phi), 0.2)
      const cb = Math.max(Math.cos(b.phi), 0.2)
      const va = a.omega * radius * ca
      const vb = b.omega * radius * cb
      const closing = va - vb
      if (closing <= 0) return
      const impulse = ((1 + clamp(live.current.bounce)) * closing) / (wa + wb)
      a.omega = (va - wa * impulse) / (radius * ca)
      b.omega = (vb + wb * impulse) / (radius * cb)
      // A knock lights both letters, harder knocks more.
      const flash = clamp(closing / (radius * w0() * 0.35))
      a.glow = Math.max(a.glow, flash)
      b.glow = Math.max(b.glow, flash)
    }

    const step = (dt: number) => {
      const h = dt / SUBSTEPS
      const drag = energy() < SETTLE_BELOW ? SETTLE_DRAG : DRAG
      const w = w0()
      for (let s = 0; s < SUBSTEPS; s++) {
        for (const bob of bobs) {
          if (bob.held) continue
          bob.omega -= w * w * Math.sin(bob.phi) * h
          bob.omega *= 1 - drag * h
          bob.phi += bob.omega * h
        }
        // Sweep both ways so a knock travels the whole row in one step.
        for (let it = 0; it < ITERATIONS; it++) {
          for (let i = 0; i + 1 < bobs.length; i++) collide(bobs[i], bobs[i + 1])
          for (let i = bobs.length - 2; i >= 0; i--) collide(bobs[i], bobs[i + 1])
        }
      }
    }

    const lift = () => {
      const bob = side % 2 === 0 ? bobs[0] : bobs[bobs.length - 1]
      if (!bob || hand) return
      pull = { bob, start: clock, to: side % 2 === 0 ? -LIFT_ANGLE : LIFT_ANGLE }
      side++
    }

    tick.current = (delta) => {
      const dt = Math.min(delta, 1 / 30)
      clock += dt
      if (pull) {
        const t = (clock - pull.start) / LIFT_TIME
        if (t >= 1.25) {
          pull.bob.held = false
          pull.bob.omega = 0
          pull = null
        } else {
          pull.bob.held = true
          pull.bob.phi = pull.to * easeOut(Math.min(t, 1))
          pull.bob.omega = 0
        }
      }
      const moving = hand || pull || energy() > REST
      if (moving) {
        idle = 0
        step(dt)
      } else {
        for (const bob of bobs) {
          bob.phi = 0
          bob.omega = 0
        }
        idle += dt
        const { intro: first, repeat: again } = live.current
        if (!greeted && first && idle > 0.4) {
          greeted = true
          lift()
        } else if ((greeted || !first) && again > 0 && idle > again) {
          greeted = true
          lift()
        }
      }
      for (const bob of bobs) bob.glow *= Math.exp(-dt * 5)
      draw()
    }

    const local = (event: PointerEvent) => {
      const r = stage.getBoundingClientRect()
      return { x: event.clientX - r.left, y: event.clientY - r.top }
    }
    const bobAt = (x: number, y: number, slack: number) =>
      bobs.find((bob) => {
        const shift = radius * Math.sin(bob.phi)
        return x > bob.left + shift - slack && x < bob.right + shift + slack && y > bob.top - slack && y < bob.bottom + slack
      })

    const onDown = (event: PointerEvent) => {
      if (hand || event.button !== 0) return
      const p = local(event)
      const bob = bobAt(p.x, p.y, Number.parseFloat(getComputedStyle(lettersEl).fontSize) * 0.1)
      if (!bob) return
      stage.setPointerCapture?.(event.pointerId)
      pull = null
      bob.held = true
      bob.omega = 0
      hand = { id: event.pointerId, bob, startX: p.x - radius * Math.sin(bob.phi), moved: false, prev: bob.phi, prevTime: event.timeStamp, spin: 0 }
      stage.dataset.grabbing = ""
    }
    const onMove = (event: PointerEvent) => {
      const p = local(event)
      if (hand && event.pointerId === hand.id) {
        const dx = p.x - hand.startX
        if (Math.abs(dx) > 3) hand.moved = true
        // The letter follows the finger sideways along its arc.
        const phi = Math.asin(clamp(dx / radius, -Math.sin(MAX_ANGLE), Math.sin(MAX_ANGLE)))
        const dt = Math.max(event.timeStamp - hand.prevTime, 8) / 1000
        hand.spin = hand.spin * 0.4 + ((phi - hand.prev) / dt) * 0.6
        hand.prev = phi
        hand.prevTime = event.timeStamp
        hand.bob.phi = phi
        hand.bob.omega = hand.spin
        return
      }
      if (event.pointerType === "touch") {
        sweep = null
        return
      }
      const over = bobAt(p.x, p.y, 0) ?? null
      if (sweep && over && over !== sweep.over && !over.held) {
        // Brushing through a letter knocks it the way the pointer moved.
        const dt = Math.max(event.timeStamp - sweep.t, 8) / 1000
        const vx = clamp((p.x - sweep.x) / dt, -MAX_SWEEP, MAX_SWEEP)
        over.omega += (SWEEP_PUSH * vx) / radius
        over.glow = Math.max(over.glow, 0.5)
        pull = null
      }
      sweep = { x: p.x, t: event.timeStamp, over }
    }
    const onUp = (event: PointerEvent) => {
      if (!hand || event.pointerId !== hand.id) return
      const { bob } = hand
      bob.held = false
      delete stage.dataset.grabbing
      if (hand.moved) {
        const idleHand = event.timeStamp - hand.prevTime > 60
        bob.omega = idleHand ? 0 : clamp(hand.spin, -w0() * 1.5, w0() * 1.5)
      } else {
        // A tap knocks the letter away from the side it was tapped on.
        const p = local(event)
        bob.omega += (p.x < bob.center + radius * Math.sin(bob.phi) ? 1 : -1) * w0() * TAP_ANGLE
      }
      hand = null
    }
    const onLeave = () => {
      sweep = null
    }

    measure()
    draw()
    let width = stage.clientWidth
    const resize = new ResizeObserver(() => {
      if (stage.clientWidth === width) return
      width = stage.clientWidth
      measure()
      draw()
    })
    resize.observe(stage)
    let gone = false
    document.fonts?.ready.then(() => {
      if (gone) return
      measure()
      draw()
    })
    if (!reduced) {
      stage.addEventListener("pointerdown", onDown)
      stage.addEventListener("pointermove", onMove)
      stage.addEventListener("pointerup", onUp)
      stage.addEventListener("pointercancel", onUp)
      stage.addEventListener("pointerleave", onLeave)
    }
    return () => {
      gone = true
      tick.current = null
      resize.disconnect()
      stage.removeEventListener("pointerdown", onDown)
      stage.removeEventListener("pointermove", onMove)
      stage.removeEventListener("pointerup", onUp)
      stage.removeEventListener("pointercancel", onUp)
      stage.removeEventListener("pointerleave", onLeave)
      for (const el of spans) {
        el.style.transform = ""
        el.style.textShadow = ""
      }
    }
  }, [text, reduced])

  useFrame(stageRef, (_time, delta) => tick.current?.(delta), !reduced)

  const fit = Math.max(chars.length, 5) * 0.66 + 1.8
  return (
    <div className={cn("@container flex w-full justify-center", className)}>
      <div
        ref={stageRef}
        className="relative cursor-grab touch-pan-y px-[0.9em] pt-[1.5em] pb-[0.45em] leading-none font-pack-display tracking-display select-none data-[grabbing]:cursor-grabbing motion-reduce:cursor-default"
        style={{ fontSize: `clamp(0.9rem, calc(100cqi / ${fit.toFixed(2)}), 7rem)`, color }}
      >
        <span className="sr-only">{text}</span>
        {/* The rail the letters hang from. */}
        <span
          ref={railRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[0.3em] h-[2px] rounded-full"
          style={{
            background: `linear-gradient(90deg, transparent, ${railColor} 12%, ${glowColor} 50%, ${railColor} 88%, transparent)`,
            boxShadow: `0 0 0.35em color-mix(in oklab, ${railColor} 70%, transparent)`,
          }}
        />
        <span ref={lettersRef} aria-hidden="true" className="relative block whitespace-pre">
          {chars.map((char, index) =>
            char === " " ? (
              <span key={index} className="inline-block w-[0.32em]" />
            ) : (
              <span key={index} data-letter={char} className="relative inline-block origin-top-left will-change-transform">
                <span
                  className="absolute w-px"
                  style={{ background: `linear-gradient(${glowColor}, color-mix(in oklab, ${railColor} 70%, transparent))` }}
                />
                {char}
              </span>
            )
          )}
          <span className="inline-block h-0 w-0" />
        </span>
      </div>
    </div>
  )
}
