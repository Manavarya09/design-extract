"use client"

// designlang motion: the small kit every motion shares.
// Written for the library; no third-party code.
//
// What it holds:
//   clock              one place that slows every motion down, or flattens it
//   useReducedMotion   whether the person asked for less motion
//   springAt           where a spring is, t seconds after it set off
//   springEasing       a spring as a CSS linear() easing with its duration
//   createSpring       a number (or several) that moves on a spring, can be
//                      sent somewhere new mid-flight and keeps its speed
//   useSpring          the same, held by a component
//   animate            element.animate() that obeys the clock
//   after, every       timers that obey the clock
//   usePresence        keeps an element mounted until its exit has finished
//   flip, useFlip      layout changes and shared elements: measure, change
//                      the page, then travel from the old place to the new
//   useDrag            pointer dragging with the release velocity
//   rubber, project    resistance past a limit; where a throw would land

import * as React from "react"

const canUseDom = typeof window !== "undefined"
const useIsoEffect = canUseDom ? React.useLayoutEffect : React.useEffect

// ---------------------------------------------------------------------------
// The clock. speed 0.5 plays everything in this kit at half speed (CSS
// transitions are not the kit's to slow: set their playbackRate through
// document.getAnimations()). flat replaces every spring and curve with a
// straight move of that many milliseconds; 0 jumps. Both are for looking
// closely at a motion, not for shipping.

export const clock: { speed: number; flat: number | null } = { speed: 1, flat: null }

/** What is moving on a kit spring right now: its name and the seconds since it set off. */
export const moving = new Set<{ name: string; t: number }>()

type Tick = (dt: number) => void
const ticks = new Set<Tick>()
let raf = 0
let last = 0
function loop(now: number) {
  const dt = last ? Math.min(now - last, 64) / 1000 : 1 / 60
  last = now
  for (const fn of [...ticks]) fn(dt * clock.speed)
  raf = ticks.size ? requestAnimationFrame(loop) : 0
  if (!raf) last = 0
}
/** Calls fn every frame with the seconds that passed (scaled by the clock). Returns the stop. */
export function onFrame(fn: Tick): () => void {
  if (!canUseDom) return () => {}
  ticks.add(fn)
  if (!raf) raf = requestAnimationFrame(loop)
  return () => {
    ticks.delete(fn)
    if (!ticks.size && raf) {
      cancelAnimationFrame(raf)
      raf = 0
      last = 0
    }
  }
}

/** Runs fn once, ms from now on the clock. Returns the cancel. */
export function after(ms: number, fn: () => void): () => void {
  let left = ms / 1000
  const stop = onFrame((dt) => {
    left -= dt
    if (left <= 0) {
      stop()
      fn()
    }
  })
  return stop
}

/** Runs fn every ms on the clock. Returns the cancel. */
export function every(ms: number, fn: () => void): () => void {
  let left = ms / 1000
  return onFrame((dt) => {
    left -= dt
    if (left <= 0) {
      left += Math.max(ms / 1000, 0.016)
      fn()
    }
  })
}

// ---------------------------------------------------------------------------
// Reduced motion. False on the server and on the first client render, so the
// markup matches; the real answer arrives before the first paint.

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false)
  useIsoEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])
  return reduced
}

/** The answer right now, for code that runs outside React's render. */
export function prefersReducedMotion(): boolean {
  return canUseDom && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

// ---------------------------------------------------------------------------
// Springs. A spring is a stiffness and a damping (and a mass, 1 unless you
// say otherwise): the same numbers Motion, React Native Reanimated and
// react-spring take. The position is worked out exactly from the time, so a
// spring can be read at any moment and restarted from where it is.

export type Spring = { stiffness: number; damping: number; mass?: number }

/** A spring from the two numbers designers use: seconds, and bounce from 0 (none) to 1. */
export function springFrom(duration: number, bounce = 0): Spring {
  const root = (2 * Math.PI) / Math.max(duration, 0.01)
  return { stiffness: root * root, damping: 2 * Math.min(1, Math.max(0.05, 1 - bounce)) * root, mass: 1 }
}

/** Value and velocity t seconds after leaving `from` for `to` at `velocity` (units a second). */
export function springAt(spring: Spring, from: number, to: number, velocity: number, t: number): [number, number] {
  const m = spring.mass ?? 1
  const w0 = Math.sqrt(spring.stiffness / m)
  const zeta = spring.damping / (2 * Math.sqrt(spring.stiffness * m))
  const d0 = from - to
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta)
    const b = (velocity + zeta * w0 * d0) / wd
    const e = Math.exp(-zeta * w0 * t)
    const cos = Math.cos(wd * t)
    const sin = Math.sin(wd * t)
    return [to + e * (d0 * cos + b * sin), e * ((b * wd - zeta * w0 * d0) * cos - (d0 * wd + zeta * w0 * b) * sin)]
  }
  if (zeta === 1) {
    const b = velocity + w0 * d0
    const e = Math.exp(-w0 * t)
    return [to + e * (d0 + b * t), e * (b - w0 * (d0 + b * t))]
  }
  const s = w0 * Math.sqrt(zeta * zeta - 1)
  const r1 = -zeta * w0 + s
  const r2 = -zeta * w0 - s
  const a = (velocity - r2 * d0) / (r1 - r2)
  const b = d0 - a
  const e1 = Math.exp(r1 * t)
  const e2 = Math.exp(r2 * t)
  return [to + a * e1 + b * e2, a * r1 * e1 + b * r2 * e2]
}

/** Seconds until a spring over a distance of 1 stays within a thousandth of its end. */
export function springRest(spring: Spring): number {
  let rest = 0
  for (let t = 0; t <= 6; t += 1 / 120) if (Math.abs(springAt(spring, 0, 1, 0, t)[0] - 1) > 0.001) rest = t
  return Math.min(rest + 1 / 120, 6)
}

/**
 * A spring for CSS and element.animate(): a linear() easing and the duration
 * to use with it. A CSS spring has a fixed length and forgets its speed when
 * it is interrupted; use createSpring where a finger or pointer is involved.
 */
export function springEasing(spring: Spring): { easing: string; duration: number } {
  const rest = springRest(spring)
  const steps = Math.min(64, Math.max(12, Math.round(rest * 50)))
  const points: string[] = []
  for (let i = 0; i <= steps; i++) points.push(i === steps ? "1" : String(Math.round(springAt(spring, 0, 1, 0, (rest * i) / steps)[0] * 1000) / 1000))
  return { easing: `linear(${points.join(", ")})`, duration: Math.round(rest * 1000) }
}

export type SpringHandle = {
  /** The values now. */
  get(): number[]
  /** Their speeds now, in units a second. */
  velocity(): number[]
  /** Head for new values from wherever it is, keeping its speed (or the speeds given). */
  to(target: number[], velocity?: number[]): void
  /** Be at these values now, at rest. */
  jump(value: number[]): void
  /** Stop where it is. */
  stop(): void
  moving(): boolean
}

/**
 * One or more numbers on a spring. onChange is called with the values every
 * frame while they move; onRest when they arrive. With reduced motion (and
 * with clock.flat = 0) a call to `to` arrives at once.
 */
export function createSpring(
  initial: number[],
  spring: Spring | (() => Spring),
  onChange: (values: number[]) => void,
  { onRest, name = "spring" }: { onRest?: () => void; name?: string } = {}
): SpringHandle {
  let from = [...initial]
  let target = [...initial]
  let now = [...initial]
  let speed = initial.map(() => 0)
  let v0 = [...speed]
  let stop: (() => void) | null = null
  const entry = { name, t: 0 }
  const params = () => (typeof spring === "function" ? spring() : spring)
  const halt = () => {
    if (stop) stop()
    stop = null
    moving.delete(entry)
  }
  const arrive = () => {
    halt()
    now = [...target]
    speed = now.map(() => 0)
    onChange(now)
    onRest?.()
  }
  const frame = (dt: number) => {
    entry.t += dt
    const flat = clock.flat
    if (flat !== null) {
      const p = flat <= 0 ? 1 : Math.min(entry.t / (flat / 1000), 1)
      now = from.map((f, i) => f + (target[i] - f) * p)
      if (p >= 1) return arrive()
      return onChange(now)
    }
    const s = params()
    let done = true
    for (let i = 0; i < now.length; i++) {
      const [x, v] = springAt(s, from[i], target[i], v0[i], entry.t)
      now[i] = x
      speed[i] = v
      const scale = Math.max(Math.abs(target[i] - from[i]), Math.abs(v0[i]) * 0.05, 1e-6)
      if (Math.abs(x - target[i]) > scale * 0.001 || Math.abs(v) > scale * 0.01) done = false
    }
    if (done) return arrive()
    onChange(now)
  }
  return {
    get: () => now,
    velocity: () => speed,
    moving: () => stop !== null,
    to(next, velocity) {
      from = [...now]
      v0 = velocity ? [...velocity] : [...speed]
      target = [...next]
      entry.t = 0
      if (prefersReducedMotion() || clock.flat === 0) return arrive()
      if (!stop) {
        moving.add(entry)
        stop = onFrame(frame)
      }
    },
    jump(value) {
      halt()
      from = [...value]
      target = [...value]
      now = [...value]
      speed = value.map(() => 0)
      onChange(now)
    },
    stop: halt,
  }
}

/** createSpring held by a component: made once, stopped when the component goes. */
export function useSpring(
  initial: number[],
  spring: Spring,
  onChange: (values: number[]) => void,
  options: { onRest?: () => void; name?: string } = {}
): SpringHandle {
  const live = React.useRef({ spring, onChange, onRest: options.onRest })
  live.current = { spring, onChange, onRest: options.onRest }
  const handle = React.useRef<SpringHandle | null>(null)
  if (!handle.current) {
    handle.current = createSpring(
      initial,
      () => live.current.spring,
      (v) => live.current.onChange(v),
      { onRest: () => live.current.onRest?.(), name: options.name }
    )
  }
  React.useEffect(() => () => handle.current?.stop(), [])
  return handle.current
}

// ---------------------------------------------------------------------------
// element.animate() that obeys the clock. Returns null where the browser has
// no Web Animations.

export function animate(
  el: Element | null,
  keyframes: Keyframe[] | PropertyIndexedKeyframes,
  timing: { duration: number; easing?: string; delay?: number; fill?: FillMode; iterations?: number }
): Animation | null {
  if (!el || typeof el.animate !== "function") return null
  const flat = clock.flat
  const animation = el.animate(
    keyframes,
    flat === null ? timing : { ...timing, duration: Math.max(flat, 1), easing: "linear", delay: 0 }
  )
  animation.playbackRate = clock.speed
  return animation
}

// ---------------------------------------------------------------------------
// Presence. An element that leaves has to stay in the page until its exit has
// played. Give the element data-state={state} and write the exit as a CSS
// transition on [data-state="closed"]; the entrance comes from
// @starting-style. Opening again mid-exit turns the transition round from
// where it is.

export function usePresence(open: boolean, ref: React.RefObject<Element | null>): { mounted: boolean; state: "open" | "closed" } {
  const [mounted, setMounted] = React.useState(open)
  if (open && !mounted) setMounted(true)
  React.useEffect(() => {
    if (open || !mounted) return
    let cancelled = false
    // Two frames: one for the closed style to apply, one for its transitions to exist.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const el = ref.current
        const running = el && typeof el.getAnimations === "function" ? el.getAnimations({ subtree: true }).filter((a) => a.effect?.getComputedTiming().endTime !== Infinity) : []
        Promise.allSettled(running.map((a) => a.finished)).then(() => {
          if (!cancelled) setMounted(false)
        })
      })
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [open, mounted, ref])
  return { mounted: open || mounted, state: open ? "open" : "closed" }
}

// ---------------------------------------------------------------------------
// FLIP: first, last, invert, play. Measure where an element is, change the
// page, then call flip with the old box: the element is moved back to where
// it was with a transform and released to travel to its new place. Only
// transform is animated, whatever changed in the layout.

export type Box = { left: number; top: number; width: number; height: number }
export type FlipTiming = { spring: Spring } | { duration: number; easing: string }

const flips = new WeakMap<HTMLElement, { handle?: SpringHandle; animation?: Animation | null; box: Box }>()

/**
 * Moves el from the box it had to the box it has now. size: false travels
 * without stretching (for text). Rounded corners keep their shape. Children marked data-flip-counter are scaled
 * the other way so they keep their shape while their parent stretches. Called
 * again mid-flight it sets off from where the element is, at the speed it has.
 */
export function flip(el: HTMLElement, first: Box, timing: FlipTiming, { size = true, name = "move", onRest }: { size?: boolean; name?: string; onRest?: () => void } = {}) {
  const old = flips.get(el)
  const carried = old?.handle?.moving() ? old.handle.velocity().map((v, i) => (i === 2 ? v * old.box.width : i === 3 ? v * old.box.height : v)) : [0, 0, 0, 0]
  old?.handle?.stop()
  old?.animation?.cancel()
  const counters = [...el.querySelectorAll<HTMLElement>("[data-flip-counter]")]
  const clear = () => {
    el.style.transform = ""
    el.style.transformOrigin = ""
    el.style.borderRadius = ""
    for (const c of counters) {
      c.style.transform = ""
      c.style.transformOrigin = ""
    }
  }
  clear()
  const r = el.getBoundingClientRect()
  const box = { left: r.left, top: r.top, width: r.width, height: r.height }
  if (!box.width || !box.height) return
  const start = [first.left - box.left, first.top - box.top, size ? first.width / box.width : 1, size ? first.height / box.height : 1]
  if (Math.abs(start[0]) < 0.5 && Math.abs(start[1]) < 0.5 && Math.abs(start[2] - 1) < 0.005 && Math.abs(start[3] - 1) < 0.005) return
  if (prefersReducedMotion() || clock.flat === 0) {
    flips.delete(el)
    onRest?.()
    return
  }
  // Corners are scaled with the box; this many pixels of radius are put back.
  const radius = size ? parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 : 0
  const corners = (v: number[]) => `${(radius / Math.max(v[2], 0.01)).toFixed(2)}px / ${(radius / Math.max(v[3], 0.01)).toFixed(2)}px`
  const transform = (v: number[]) => `translate(${v[0].toFixed(2)}px, ${v[1].toFixed(2)}px) scale(${v[2].toFixed(4)}, ${v[3].toFixed(4)})`
  if ("spring" in timing) {
    const paint = (v: number[]) => {
      el.style.transformOrigin = "0 0"
      el.style.transform = transform(v)
      if (radius) el.style.borderRadius = corners(v)
      for (const c of counters) {
        c.style.transformOrigin = "0 0"
        c.style.transform = `scale(${(1 / Math.max(v[2], 0.01)).toFixed(4)}, ${(1 / Math.max(v[3], 0.01)).toFixed(4)})`
      }
    }
    const handle = createSpring(start, timing.spring, paint, {
      name,
      onRest: () => {
        clear()
        flips.delete(el)
        onRest?.()
      },
    })
    paint(start)
    flips.set(el, { handle, box })
    handle.to([0, 0, 1, 1], [carried[0], carried[1], carried[2] / box.width, carried[3] / box.height])
  } else {
    const animation = animate(el, [{ transformOrigin: "0 0", transform: transform(start), ...(radius ? { borderRadius: corners(start) } : null) }, { transformOrigin: "0 0", transform: "none", ...(radius ? { borderRadius: `${radius}px` } : null) }], timing)
    for (const c of counters) animate(c, [{ transformOrigin: "0 0", transform: `scale(${1 / start[2]}, ${1 / start[3]})` }, { transformOrigin: "0 0", transform: "none" }], timing)
    flips.set(el, { animation, box })
    animation?.finished.then(() => { flips.delete(el); onRest?.() }, () => {})
  }
}

/**
 * FLIP for everything marked data-flip="<a name>" inside root. Call read()
 * just before the state change; after React has drawn the change each marked
 * element travels from its old box to its new one. Two different elements
 * with the same name, one before and one after, are treated as one element
 * that moved: that is a shared-element transition.
 */
export function useFlip(root: React.RefObject<HTMLElement | null>, timing: FlipTiming, options: { size?: boolean; name?: string } = {}): { read(): void } {
  const boxes = React.useRef<Map<string, Box> | null>(null)
  const live = React.useRef({ timing, options })
  live.current = { timing, options }
  useIsoEffect(() => {
    const before = boxes.current
    if (!before || !root.current) return
    boxes.current = null
    for (const el of root.current.querySelectorAll<HTMLElement>("[data-flip]")) {
      const box = before.get(el.dataset.flip || "")
      if (box) flip(el, box, live.current.timing, live.current.options)
    }
  })
  return React.useMemo(
    () => ({
      read() {
        const map = new Map<string, Box>()
        for (const el of root.current?.querySelectorAll<HTMLElement>("[data-flip]") || []) {
          const r = el.getBoundingClientRect()
          if (r.width && r.height) map.set(el.dataset.flip || "", { left: r.left, top: r.top, width: r.width, height: r.height })
        }
        boxes.current = map
      },
    }),
    [root]
  )
}

// ---------------------------------------------------------------------------
// Dragging. Follows one pointer from press to release and reports how far it
// has gone and, at the end, how fast it was going (pixels a second, from the
// last tenth of a second). Give the element touch-action: none (or pan-y for
// a sideways drag) so the browser does not scroll instead.

export type DragHandlers = {
  /** Return false to refuse this press. */
  onStart?: (event: PointerEvent) => boolean | void
  onMove: (dx: number, dy: number, event: PointerEvent) => void
  onEnd: (velocityX: number, velocityY: number, dx: number, dy: number) => void
}

export function useDrag(ref: React.RefObject<HTMLElement | null>, handlers: DragHandlers) {
  const live = React.useRef(handlers)
  live.current = handlers
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    let id = -1
    let x0 = 0
    let y0 = 0
    let trail: { x: number; y: number; t: number }[] = []
    const down = (e: PointerEvent) => {
      if (id !== -1 || (e.pointerType === "mouse" && e.button !== 0)) return
      if (live.current.onStart?.(e) === false) return
      id = e.pointerId
      x0 = e.clientX
      y0 = e.clientY
      trail = [{ x: x0, y: y0, t: e.timeStamp }]
      try { el.setPointerCapture(id) } catch { /* a synthetic pointer cannot be captured */ }
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
      while (trail.length > 2 && e.timeStamp - trail[0].t > 100) trail.shift()
      live.current.onMove(e.clientX - x0, e.clientY - y0, e)
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = -1
      const a = trail[0]
      const b = trail[trail.length - 1]
      const dt = Math.max(b.t - a.t, 1) / 1000
      // A pointer that stopped before it let go has no speed left.
      const still = e.timeStamp - b.t > 80 || trail.length < 2
      live.current.onEnd(still ? 0 : ((b.x - a.x) / dt) * clock.speed, still ? 0 : ((b.y - a.y) / dt) * clock.speed, e.clientX - x0, e.clientY - y0)
    }
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    return () => {
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
    }
  }, [ref])
}

/** How far something dragged `distance` past a limit should appear to move: less and less. */
export function rubber(distance: number, range: number, stiffness = 0.55): number {
  const sign = distance < 0 ? -1 : 1
  const d = Math.abs(distance)
  return sign * ((d * range * stiffness) / (range + stiffness * d))
}

/** How much further something released at `velocity` (pixels a second) would coast. */
export function project(velocity: number, deceleration = 0.998): number {
  return ((velocity / 1000) * deceleration) / (1 - deceleration)
}
