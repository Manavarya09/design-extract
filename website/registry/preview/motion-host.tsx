// What a motion's preview page runs: the motion's demo on a stage, with the
// values of its controls, like an effect's page. On top of that it does the
// four things every motion page offers, in one place, so no demo has to:
//
//   slow motion   every CSS transition, CSS animation and Web Animation on
//                 the page has its playback rate set, and the kit's clock is
//                 slowed, so springs and timers follow
//   with/without  "average" turns every transition into 500ms linear;
//                 "off" makes everything arrive at once
//   play          the demo is given a `play` number that goes up: when it
//                 changes, the demo does its main action (opens the dialog,
//                 adds the row). The page's Play button and a changed control
//                 both send it; a card on /library sends it on a timer
//   progress      the page is told, every frame, what is running and how far
//                 in it is, so the curve graph can run a dot along the curve
//
// Messages use the same name as the effects' (dlFx) so the library page's
// controls panel and the cards' pointer forwarding work unchanged.

import * as React from "react"

import { clock, moving } from "../motion/lib/motion"
import { defaultsOf, type Control, type Values } from "./fx-host"

type Mode = "tuned" | "average" | "off"
const SPEEDS = [1, 0.5, 0.25, 0.1]
const FLAT: Record<Mode, string> = {
  tuned: "",
  average: "*,*::before,*::after,*::backdrop{transition-duration:500ms!important;transition-timing-function:linear!important;transition-delay:0s!important}",
  off: "*,*::before,*::after,*::backdrop{transition-duration:1ms!important;transition-delay:0s!important;animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important}",
}
const EASING = /^(?:linear|ease|ease-in|ease-out|ease-in-out|cubic-bezier\(\s*-?[\d.]+\s*(?:,\s*-?[\d.]+\s*){3}\)|linear\([\d.,\s%-]+\))$/

// Only values a control allows get through. An easing may also be any curve
// (the "use my site's motion" switch sends the site's own).
function clean(controls: Control[], raw: unknown): Values {
  const out = defaultsOf(controls)
  if (!raw || typeof raw !== "object") return out
  for (const c of controls) {
    const v = (raw as Record<string, unknown>)[c.prop]
    if (c.type === "range" && typeof v === "number" && Number.isFinite(v)) out[c.prop] = Math.min(c.max as number, Math.max(c.min as number, v))
    else if ((c.type === "select" || c.type === "colour") && c.options?.some((o) => o.value === v)) out[c.prop] = v as string | number
    else if (c.type === "select" && /easing/i.test(c.prop) && typeof v === "string" && v.length < 400 && EASING.test(v.trim())) out[c.prop] = v.trim()
    else if (c.type === "toggle" && typeof v === "boolean") out[c.prop] = v
    else if (c.type === "text" && typeof v === "string") out[c.prop] = v.slice(0, 120)
  }
  return out
}

/** Calls fn each time `play` goes up (not on the first render). For demos. */
export function usePlay(play: number | undefined, fn: () => void) {
  const saved = React.useRef(fn)
  saved.current = fn
  const seen = React.useRef(play)
  React.useEffect(() => {
    if (seen.current === play) return
    seen.current = play
    saved.current()
  }, [play])
}

const timed = (a: Animation) => typeof DocumentTimeline === "undefined" || a.timeline instanceof DocumentTimeline

export function MotionHost({ slug, controls, Demo, thumb = false }: { slug: string; controls: Control[]; Demo: React.ComponentType<Values & { thumb?: boolean; play?: number }>; thumb?: boolean }) {
  const stage = React.useRef<HTMLDivElement>(null)
  const [near, setNear] = React.useState(!thumb)
  React.useEffect(() => {
    const el = stage.current
    if (!thumb || !el) return
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "60px" })
    observer.observe(el)
    return () => observer.disconnect()
  }, [thumb])
  const [values, setValues] = React.useState<Values>(() => defaultsOf(controls))
  const [run, setRun] = React.useState(0)
  const [play, setPlay] = React.useState(0)
  const [speed, setSpeed] = React.useState(1)
  const [mode, setMode] = React.useState<Mode>("tuned")

  React.useEffect(() => {
    let over: Element | null = null
    let replay = 0
    const fire = (target: Element, type: string, x: number, y: number) =>
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, view: window }))
    const onMessage = (event: MessageEvent) => {
      // A page opened from a file (the check script does that) has no origin to compare.
      const trusted = event.origin === window.location.origin || window.location.protocol === "file:"
      if (!trusted || !event.data || event.data.dlFx !== slug) return
      const data = event.data
      if (data.values) {
        setValues(clean(controls, data.values))
        // A changed value is shown: the motion plays again once the slider rests.
        window.clearTimeout(replay)
        if (data.show) replay = window.setTimeout(() => setPlay((n) => n + 1), 380)
      }
      if (data.replay) setRun((n) => n + 1)
      if (data.play) setPlay((n) => n + 1)
      if (SPEEDS.includes(data.speed)) setSpeed(data.speed)
      if (data.mode === "tuned" || data.mode === "average" || data.mode === "off") setMode(data.mode)
      if (data.pointer === null && over) {
        fire(over, "pointerout", -1, -1)
        fire(over, "pointerleave", -1, -1)
        document.documentElement.dispatchEvent(new PointerEvent("pointerleave"))
        over = null
      } else if (data.pointer) {
        const x = data.pointer.x * window.innerWidth
        const y = data.pointer.y * window.innerHeight
        const target = document.elementFromPoint(x, y)
        if (!target) return
        if (target !== over) {
          if (over) fire(over, "pointerout", x, y)
          fire(target, "pointerover", x, y)
          over = target
        }
        fire(target, "pointermove", x, y)
      }
    }
    window.addEventListener("message", onMessage)
    return () => {
      window.removeEventListener("message", onMessage)
      window.clearTimeout(replay)
    }
  }, [slug, controls])

  // On a card the motion plays by itself, every few seconds, while in view.
  React.useEffect(() => {
    if (!thumb || !near || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const first = window.setTimeout(() => setPlay((n) => n + 1), 700)
    // A slow motion asks for a longer turn: its demo says so (Demo.cycle, in ms).
    const timer = window.setInterval(() => setPlay((n) => n + 1), (Demo as { cycle?: number }).cycle || 2600)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [thumb, near, Demo])

  // Speed and mode: the kit's clock, a stylesheet for the CSS, and a frame
  // loop that keeps every running animation at the chosen rate and tells the
  // page what is running.
  React.useEffect(() => {
    clock.speed = speed
    clock.flat = mode === "tuned" ? null : mode === "average" ? 500 : 0
    const sheet = document.createElement("style")
    sheet.textContent = FLAT[mode]
    document.head.appendChild(sheet)
    // For the check script, which looks at what the kit is moving.
    ;(window as unknown as { __dlMotion?: unknown }).__dlMotion = { moving, clock }
    let raf = 0
    let told = false
    const tell = (run: unknown) => {
      if (thumb || window.parent === window) return
      try { window.parent.postMessage({ dlMotion: slug, run }, window.location.origin) } catch { /* no page around the frame */ }
    }
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const all = typeof document.getAnimations === "function" ? document.getAnimations() : []
      let best: { rank: number; elapsed: number; duration: number; easing: string; property: string } | null = null
      for (const a of all) {
        if (!timed(a)) continue
        if (a.playbackRate !== speed) a.playbackRate = speed
        if (a.playState !== "running" || !a.effect) continue
        const t = a.effect.getComputedTiming()
        const duration = typeof t.duration === "number" ? t.duration : 0
        const elapsed = Number(a.currentTime ?? 0) - (t.delay ?? 0)
        if (elapsed < 0 || duration <= 0) continue
        const property = (a as CSSTransition).transitionProperty || ""
        const target = (a.effect as KeyframeEffect).target
        const rank = (target?.closest?.("[data-motion-track]") ? 4 : 0) + (property && property !== "opacity" ? 2 : 0) + (t.iterations === Infinity ? 0 : 1)
        if (!best || rank > best.rank || (rank === best.rank && elapsed > best.elapsed)) best = { rank, elapsed: t.iterations === Infinity ? elapsed % duration : elapsed, duration, easing: String(t.easing || "linear"), property }
      }
      let spring: { name: string; elapsed: number } | null = null
      for (const m of moving) if (!spring || m.t * 1000 > spring.elapsed) spring = { name: m.name, elapsed: m.t * 1000 }
      if (spring) { tell({ spring: spring.name, elapsed: spring.elapsed }); told = true }
      else if (best) { tell({ elapsed: best.elapsed, duration: best.duration, easing: best.easing, property: best.property }); told = true }
      else if (told) { tell(null); told = false }
    }
    // A card on /library is never slowed and tells nobody anything: it runs no
    // loop of its own, so a page of cards costs nothing while they are still.
    if (!thumb) raf = requestAnimationFrame(frame)
    // A transition is slowed the moment it starts, not a frame later: at a
    // tenth of the speed one full-speed frame would show as a jump.
    const slow = () => { if (speed !== 1 && typeof document.getAnimations === "function") for (const a of document.getAnimations()) if (timed(a) && a.playbackRate !== speed) a.playbackRate = speed }
    // Asking for the animations right after the page changes makes the browser
    // start the transitions that change causes, so they are slowed before a frame is drawn.
    const watcher = speed !== 1 && typeof MutationObserver !== "undefined" ? new MutationObserver(slow) : null
    watcher?.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "open", "hidden", "aria-expanded", "aria-checked", "aria-selected", "aria-pressed", "aria-current", "data-state", "data-open", "data-pressed", "data-hovered"] })
    document.addEventListener("transitionrun", slow, true)
    document.addEventListener("animationstart", slow, true)
    return () => {
      watcher?.disconnect()
      document.removeEventListener("transitionrun", slow, true)
      document.removeEventListener("animationstart", slow, true)
      cancelAnimationFrame(raf)
      sheet.remove()
      clock.speed = 1
      clock.flat = null
    }
  }, [speed, mode, slug, thumb])

  return (
    <div ref={stage} className="grid min-h-screen bg-background text-foreground">
      {near ? <Demo key={run} {...values} play={play} {...(thumb ? { thumb: true } : null)} /> : null}
    </div>
  )
}
