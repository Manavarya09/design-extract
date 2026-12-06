// What an effect's preview page runs: the effect's demo on a stage, with the
// values of its controls. The library page posts new values and replay
// requests to the frame; the demo is drawn again with them. On a card on
// /library the page also forwards the pointer, so hover effects answer there.

import * as React from "react"

export type Control = {
  prop: string
  label: string
  type: "range" | "select" | "toggle" | "colour" | "text"
  default: number | string | boolean
  min?: number
  max?: number
  step?: number
  options?: { value: string | number; label: string }[]
}

export type Values = Record<string, number | string | boolean>

export const defaultsOf = (controls: Control[]): Values =>
  Object.fromEntries(controls.map((c) => [c.prop, c.default]))

// Only values a control allows get through.
function clean(controls: Control[], raw: unknown): Values {
  const out = defaultsOf(controls)
  if (!raw || typeof raw !== "object") return out
  for (const c of controls) {
    const v = (raw as Record<string, unknown>)[c.prop]
    if (c.type === "range" && typeof v === "number" && Number.isFinite(v)) out[c.prop] = Math.min(c.max as number, Math.max(c.min as number, v))
    else if ((c.type === "select" || c.type === "colour") && c.options?.some((o) => o.value === v)) out[c.prop] = v as string | number
    else if (c.type === "toggle" && typeof v === "boolean") out[c.prop] = v
    else if (c.type === "text" && typeof v === "string") out[c.prop] = v.slice(0, 120)
  }
  return out
}

// thumb: the page is a card on /library. The demo is then mounted only while
// the card is on screen, so a page of cards never holds more live canvases
// (or WebGL contexts) than fit in the window, and it is given `thumb` so it
// can show the effect alone.
export function FxHost({ slug, controls, Demo, thumb = false }: { slug: string; controls: Control[]; Demo: React.ComponentType<Values & { thumb?: boolean }>; thumb?: boolean }) {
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
  React.useEffect(() => {
    let over: Element | null = null
    const fire = (target: Element, type: string, x: number, y: number) =>
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, view: window }))
    const onMessage = (event: MessageEvent) => {
      // A page opened from a file (the check script does that) has no origin to compare.
      const trusted = event.origin === window.location.origin || window.location.protocol === "file:"
      if (!trusted || !event.data || event.data.dlFx !== slug) return
      const data = event.data
      if (data.values) setValues(clean(controls, data.values))
      if (data.replay) setRun((n) => n + 1)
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
    return () => window.removeEventListener("message", onMessage)
  }, [slug, controls])
  return (
    <div ref={stage} className="grid min-h-screen bg-background text-foreground">
      {near ? <Demo key={run} {...values} {...(thumb ? { thumb: true } : null)} /> : null}
    </div>
  )
}

// A box with its own scrollbar, for effects that follow scrolling. A preview
// frame is as tall as its content and never scrolls itself, so the demo
// scrolls inside this. Until someone scrolls it, it moves slowly on its own
// (not with reduced motion), so the effect is seen without being asked for.
export function ScrollBox({ children, className = "", auto = true, label = "Scroll to see the effect" }: { children: React.ReactNode; className?: string; auto?: boolean; label?: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el || !auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let raf = 0
    let last = 0
    let dir = 1
    let wait = 900
    let at = el.scrollTop
    let visible = false
    const step = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 16
      last = now
      const max = el.scrollHeight - el.clientHeight
      if (wait > 0) wait -= dt
      else if (max > 0) {
        at += dir * dt * 0.09
        if (at >= max) { at = max; dir = -1; wait = 1400 }
        if (at <= 0) { at = 0; dir = 1; wait = 1400 }
        el.scrollTop = at
      }
      raf = requestAnimationFrame(step)
    }
    const sync = () => {
      if (visible && !document.hidden && !raf) { last = 0; raf = requestAnimationFrame(step) }
      else if ((!visible || document.hidden) && raf) { cancelAnimationFrame(raf); raf = 0 }
    }
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    io.observe(el)
    const stop = () => { visible = false; sync(); io.disconnect(); off() }
    const off = () => { for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) el.removeEventListener(type, stop) }
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) el.addEventListener(type, stop, { passive: true })
    document.addEventListener("visibilitychange", sync)
    return () => { io.disconnect(); off(); document.removeEventListener("visibilitychange", sync); if (raf) cancelAnimationFrame(raf) }
  }, [auto])
  return (
    <div ref={ref} tabIndex={0} role="region" aria-label={label} className={`overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${className}`}>
      {children}
    </div>
  )
}
