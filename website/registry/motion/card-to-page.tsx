"use client"

// designlang motion: Card to page.
// Written for the library; no third-party code.
// A list of cards where one grows into the full detail view and goes back to
// its place (a container transform). The page is drawn at its full size from
// the start and uncovered: its edge and its face are two layers cut to the
// card's box with clip-path, and the cut opens to the whole view, so the
// border stays one pixel and the corners stay round at every size. The
// content rides with the card's top left corner and is never scaled. What
// only the card shows fades out first, and the detail fades in after it.
// Close it mid-flight and it turns round from where it is. Focus moves into
// the page when a person opens it and returns to the card when they close
// it; Escape closes. With reduced motion the page fades in and out in place.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate, prefersReducedMotion } from "./lib/motion"

export type CardPageItem = {
  id: string
  title: string
  /** One line under the title. */
  line: string
  /** Something small before the title, such as initials. */
  lead?: React.ReactNode
  /** What the page shows under the heading. */
  detail: React.ReactNode
}

export type CardToPageProps = {
  items: CardPageItem[]
  /** The open card's id, when you hold the state yourself. */
  value?: string | null
  onValueChange?: (id: string | null) => void
  /** Milliseconds the card takes to become the page. */
  duration?: number
  /** Milliseconds the page takes to become the card again. Keep it under the way in. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Milliseconds the outgoing content takes to fade; the incoming content waits that long. */
  swap?: number
  /** What the button that returns to the list says. */
  backLabel?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
type Part = "clipPath" | "transform" | "opacity"
type Timing = { duration: number; easing?: string; delay?: number }

export function CardToPage({ items, value, onValueChange, duration = 350, exitDuration = 260, easing = "cubic-bezier(0.2, 0, 0, 1)", swap = 90, backLabel = "Back", className }: CardToPageProps) {
  const uid = React.useId()
  const [own, setOwn] = React.useState<string | null>(null)
  const open = value === undefined ? own : value
  // The page stays in the tree while it shrinks back.
  const [shown, setShown] = React.useState<string | null>(open)
  if (open && shown !== open) setShown(open)

  const root = React.useRef<HTMLDivElement>(null)
  const cards = React.useRef(new Map<string, HTMLButtonElement>())
  const page = React.useRef<HTMLElement>(null)
  const edge = React.useRef<HTMLDivElement>(null)
  const face = React.useRef<HTMLDivElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)
  const body = React.useRef<HTMLDivElement>(null)
  const back = React.useRef<HTMLButtonElement>(null)
  const mark = React.useRef<HTMLSpanElement>(null)

  // How open the page is, 0 to 1: where the last run began, where it is going, and the animation that says how far it has got.
  const run = React.useRef<{ id: string; from: number; to: number; main: Animation | null; all: (Animation | null)[] } | null>(null)
  const focusIn = React.useRef(false)
  const focusBack = React.useRef<string | null>(null)
  const first = React.useRef(true)
  const feel = React.useRef({ duration, exitDuration, easing, swap })
  feel.current = { duration, exitDuration, easing, swap }

  useIsoEffect(() => {
    const started = first.current
    first.current = false
    if (!shown || !page.current || !edge.current || !face.current) return
    const to = open === shown ? 1 : 0
    const last = run.current && run.current.id === shown ? run.current : null
    // A page that is open when the component first appears is simply there.
    const at = last ? (last.main?.effect?.getComputedTiming().progress ?? 1) * (last.to - last.from) + last.from : started && to ? 1 : 0
    if (last && last.to === to) return
    const { duration, exitDuration, easing, swap } = feel.current
    const opacityOf = (el: Element | null) => (el ? getComputedStyle(el).opacity : "1")
    const was = { body: opacityOf(body.current), back: opacityOf(back.current), mark: opacityOf(mark.current), page: opacityOf(page.current) }
    for (const a of last?.all || []) a?.cancel()

    const all: (Animation | null)[] = []
    const tween = (el: HTMLElement | null, part: Part, from: string, end: string, timing: Timing) => {
      if (!el) return null
      el.style[part] = end
      const a = from === end ? null : animate(el, [{ [part]: from }, { [part]: end }], { ...timing, fill: "backwards" })
      all.push(a)
      return a
    }
    const length = Math.max((to ? duration : exitDuration) * (0.35 + 0.65 * Math.abs(to - at)), 1)
    let main: Animation | null
    if (prefersReducedMotion()) {
      // No travel: the whole page fades.
      for (const el of [edge.current, face.current, inner.current, body.current, back.current]) if (el) el.style.cssText = ""
      if (mark.current) mark.current.style.opacity = "0"
      main = tween(page.current, "opacity", at === to ? String(to) : was.page, String(to), { duration: Math.min(length, 120), easing: "linear" })
    } else {
      const card = cards.current.get(shown)?.getBoundingClientRect()
      const full = page.current.getBoundingClientRect()
      const radius = parseFloat(getComputedStyle(edge.current).borderTopLeftRadius) || 0
      face.current.style.borderRadius = `${Math.max(radius - 1, 0)}px`
      // The cut, in from each side of the page, when it is this far open.
      const gap = card ? [card.top - full.top, full.right - card.right, full.bottom - card.bottom, card.left - full.left] : [0, 0, 0, 0]
      const cut = (p: number, r: number) => `inset(${gap.map((g) => `${(g * (1 - p)).toFixed(2)}px`).join(" ")} round ${r}px)`
      const move = (p: number) => `translate(${(gap[3] * (1 - p)).toFixed(2)}px, ${(gap[0] * (1 - p)).toFixed(2)}px)`
      const timing = { duration: length, easing }
      page.current.style.opacity = ""
      main = tween(edge.current, "clipPath", cut(at, radius), cut(to, radius), timing)
      tween(face.current, "clipPath", cut(at, Math.max(radius - 1, 0)), cut(to, Math.max(radius - 1, 0)), timing)
      tween(inner.current, "transform", move(at), move(to), timing)
      // First what is leaving fades, then what is arriving.
      const quick = { duration: Math.min(swap, length), easing: "cubic-bezier(0.3, 0, 1, 1)" }
      const late = { duration: Math.max(length - swap, 1), delay: Math.min(swap, length - 1), easing: "cubic-bezier(0, 0, 0, 1)" }
      const fresh = at === 0 || at === 1
      const fade = (el: HTMLElement | null, from: string, shows: boolean) => tween(el, "opacity", fresh ? (shows ? "0" : "1") : from, shows ? "1" : "0", shows ? late : quick)
      fade(body.current, was.body, to === 1)
      fade(back.current, was.back, to === 1)
      fade(mark.current, was.mark, to === 0)
    }
    run.current = { id: shown, from: at, to, main, all }
    const id = shown
    const done = () => {
      if (run.current?.main === main && to === 0) setShown((now) => (now === id ? null : now))
    }
    if (main) main.finished.then(done, () => {})
    else done()
  }, [open, shown])

  // Focus follows the person, not the animation: in when they open, back when they close.
  useIsoEffect(() => {
    if (open && focusIn.current) back.current?.focus({ preventScroll: true })
    else if (!open && focusBack.current) cards.current.get(focusBack.current)?.focus({ preventScroll: true })
    focusIn.current = false
    focusBack.current = null
  }, [open])

  const set = (next: string | null) => {
    if (value === undefined) setOwn(next)
    onValueChange?.(next)
  }
  const openCard = (id: string) => {
    focusIn.current = true
    set(id)
  }
  const close = () => {
    focusBack.current = open
    set(null)
  }
  // Closed from outside while focus is inside the page: it still goes home.
  const seen = React.useRef(open)
  if (seen.current !== open) {
    if (seen.current && !open && !focusBack.current && typeof document !== "undefined" && page.current?.contains(document.activeElement)) focusBack.current = seen.current
    seen.current = open
  }

  const item = items.find((i) => i.id === shown)
  const row = "flex items-center gap-3 p-3.5"
  const words = (it: CardPageItem, heading?: boolean) => (
    <span className="min-w-0 flex-1">
      <span id={heading ? `${uid}-title` : undefined} role={heading ? "heading" : undefined} aria-level={heading ? 3 : undefined} className="block truncate text-sm font-medium">
        {it.title}
      </span>
      <span className="block truncate text-sm text-muted-foreground">{it.line}</span>
    </span>
  )
  const chevron = (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground">
      <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )

  return (
    <div
      ref={root}
      className={cn("relative", className)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return
        event.stopPropagation()
        close()
      }}
    >
      <ul inert={Boolean(open)} className="grid gap-2">
        {items.map((it) => (
          <li key={it.id}>
            <button
              type="button"
              ref={(el) => {
                if (el) cards.current.set(it.id, el)
                else cards.current.delete(it.id)
              }}
              onClick={() => openCard(it.id)}
              className={cn(row, "w-full cursor-pointer rounded-card border border-border bg-card text-left text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring")}
            >
              {it.lead}
              {words(it)}
              <span className="grid h-9 place-items-center px-1">{chevron}</span>
            </button>
          </li>
        ))}
      </ul>
      {item ? (
        <section ref={page} key={item.id} aria-labelledby={`${uid}-title`} inert={open !== item.id} className={cn("absolute inset-0", open !== item.id && "pointer-events-none")}>
          <div ref={edge} aria-hidden="true" data-motion-track="" className="absolute inset-0 rounded-card bg-card">
            <div className="absolute inset-0 bg-border" />
          </div>
          <div ref={face} className="absolute inset-px overflow-hidden rounded-card bg-card text-card-foreground">
            <div ref={inner} className="flex h-full flex-col">
              <div className={row}>
                {item.lead}
                {words(item, true)}
                <span className="relative grid h-9 shrink-0 place-items-center">
                  <span ref={mark} className="absolute right-0 grid h-9 place-items-center px-1 opacity-0">
                    {chevron}
                  </span>
                  <button
                    ref={back}
                    type="button"
                    onClick={close}
                    className="inline-flex h-9 cursor-pointer items-center rounded-button border border-input bg-background px-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {backLabel}
                  </button>
                </span>
              </div>
              <div ref={body} className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-3.5">
                {item.detail}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}
