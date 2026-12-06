"use client"

// designlang effects: Rolling menu.
// Written for the library; no third-party code.
// A site menu that fills its own box. The button opens an overlay that wipes
// in behind a leading sheet of colour; very large links rise into place one
// after another. Pointing at a link, or focusing it, rolls its letters: the
// word slides up out of a slot while a copy rolls in beneath, letter by
// letter, and an index number and an arrow slide in beside it.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useReducedMotion } from "./lib/fx"

export type RollingMenuItem = { label: string; href: string }

export type RollingMenuProps = {
  /** The large links. */
  items?: RollingMenuItem[]
  /** Small links at the foot of the overlay. */
  secondary?: RollingMenuItem[]
  /** Lines of contact details at the foot of the overlay. */
  contact?: string[]
  /** Seconds between one large link arriving and the next. */
  stagger?: number
  /** Seconds one letter takes to roll. */
  roll?: number
  /** Seconds the overlay takes to wipe in or out. */
  wipe?: number
  /** The overlay's colours: the page's own, the accent, or text and page swapped. */
  tone?: "page" | "accent" | "inverted"
  /** The edge the overlay wipes in from. */
  from?: "top" | "bottom" | "left" | "right"
  /** The name screen readers give the navigation. */
  label?: string
  /** Opens, rolls through the links and closes on a loop until someone uses it. */
  autoPlay?: boolean
  className?: string
  /** The page the menu sits over. */
  children?: React.ReactNode
}

const ITEMS: RollingMenuItem[] = [
  { label: "Work", href: "#work" },
  { label: "Studio", href: "#studio" },
  { label: "Journal", href: "#journal" },
  { label: "Contact", href: "#contact" },
]
const SECONDARY: RollingMenuItem[] = [
  { label: "Instagram", href: "#instagram" },
  { label: "Vimeo", href: "#vimeo" },
  { label: "Newsletter", href: "#newsletter" },
]
const CONTACT = ["hello@northlight.example", "14 Tannery Row, Leith"]

const mix = (a: string, share: number, b: string) => `color-mix(in oklab, ${a} ${share}%, ${b})`

const TONES = {
  page: {
    ground: "var(--background)",
    ink: "var(--foreground)",
    soft: "var(--muted-foreground)",
    hot: mix("var(--ring)", 72, "var(--foreground)"),
    sheet: "var(--primary)",
    glow: "var(--primary)",
  },
  accent: {
    ground: "var(--primary)",
    ink: "var(--primary-foreground)",
    soft: mix("var(--primary-foreground)", 74, "var(--primary)"),
    hot: mix("var(--ring)", 60, "var(--primary-foreground)"),
    sheet: "var(--ring)",
    glow: "var(--ring)",
  },
  inverted: {
    ground: "var(--foreground)",
    ink: "var(--background)",
    soft: mix("var(--background)", 70, "var(--foreground)"),
    hot: "var(--background)",
    sheet: "var(--primary)",
    glow: "var(--primary)",
  },
}

const SHUT = {
  top: "inset(0 0 100% 0)",
  bottom: "inset(100% 0 0 0)",
  left: "inset(0 100% 0 0)",
  right: "inset(0 0 0 100%)",
}
const WIPE_EASE = "cubic-bezier(.76,0,.24,1)"
const RISE_EASE = "cubic-bezier(.16,1,.3,1)"
const ring = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"

export function RollingMenu({
  items = ITEMS,
  secondary = SECONDARY,
  contact = CONTACT,
  stagger = 0.07,
  roll = 0.45,
  wipe = 0.8,
  tone = "page",
  from = "top",
  label = "Site",
  autoPlay = false,
  className,
  children,
}: RollingMenuProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const nav = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const [open, setOpen] = React.useState(false)
  const [hot, setHot] = React.useState<number | null>(null)
  // The loop stops for good once someone presses or types, and waits while a pointer is over it.
  const [taken, setTaken] = React.useState(false)
  const [waiting, setWaiting] = React.useState(false)
  const colours = TONES[tone] || TONES.page
  const moving = !reduced
  const count = items.length

  React.useEffect(() => {
    if (!autoPlay || reduced || taken || waiting || !count) return
    const timers: number[] = []
    const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms))
    const cycle = () => {
      let t = 650
      at(t, () => setOpen(true))
      t += (wipe * 1.2 + count * stagger) * 1000 + 450
      for (let i = 0; i < count; i++) {
        at(t, () => setHot(i))
        t += Math.max(roll * 1000 + 320, 620)
      }
      at(t, () => setHot(null))
      t += 380
      at(t, () => setOpen(false))
      t += wipe * 1200 + 500
      at(t, cycle)
    }
    cycle()
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [autoPlay, reduced, taken, waiting, count, wipe, stagger, roll])

  const close = React.useCallback((refocus: boolean) => {
    setOpen(false)
    setHot(null)
    if (refocus) button.current?.focus()
  }, [])

  const onKeyDown = (event: React.KeyboardEvent) => {
    setTaken(true)
    if (!open) return
    if (event.key === "Escape") {
      event.preventDefault()
      close(true)
      return
    }
    if (event.key !== "Tab" || !button.current || !nav.current) return
    // Focus stays inside: the button, then the links, then round again.
    const stops = [button.current, ...Array.from(nav.current.querySelectorAll<HTMLElement>("a[href]"))]
    const here = stops.indexOf(document.activeElement as HTMLElement)
    const next = here < 0 ? 0 : (here + (event.shiftKey ? -1 : 1) + stops.length) % stops.length
    event.preventDefault()
    stops[next].focus()
  }

  const settle = `${wipe * 1.25}s`
  const arrive = wipe * 0.5
  const size = `min(13cqw, ${Math.round(58 / Math.max(count, 3))}cqh)`

  return (
    <div
      ref={root}
      className={cn("relative isolate overflow-hidden", className)}
      onKeyDown={onKeyDown}
      onPointerDown={() => setTaken(true)}
      onPointerEnter={() => setWaiting(true)}
      onPointerLeave={() => setWaiting(false)}
    >
      <div inert={open} className="size-full">
        {children}
      </div>

      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => (open ? close(false) : setOpen(true))}
        className={cn("absolute top-4 right-4 z-30 inline-flex h-11 items-center gap-3 rounded-full pr-4 pl-5 text-sm font-semibold sm:top-6 sm:right-6", ring)}
        style={{
          background: open ? colours.ink : "var(--foreground)",
          color: open ? colours.ground : "var(--background)",
          transition: moving ? `background-color .35s ease ${open ? wipe * 0.4 : 0}s, color .35s ease ${open ? wipe * 0.4 : 0}s` : undefined,
        }}
      >
        {open ? "Close" : "Menu"}
        <span aria-hidden="true" className="relative block size-3.5">
          {[0, 1].map((bar) => (
            <span
              key={bar}
              className="absolute top-1/2 left-0 block h-0.5 w-full rounded-full bg-current"
              style={{
                transform: open ? `translateY(-50%) rotate(${bar ? -45 : 45}deg)` : `translateY(${bar ? 2 : -5}px)`,
                transition: moving ? `transform .45s ${RISE_EASE}` : undefined,
              }}
            />
          ))}
        </span>
      </button>

      <nav
        ref={nav}
        id={id}
        aria-label={label}
        className="absolute inset-0 z-20"
        style={{
          containerType: "size",
          visibility: open ? "visible" : "hidden",
          transition: moving ? `visibility 0s linear ${open ? "0s" : settle}` : undefined,
        }}
      >
        {/* The sheet of colour that leads the overlay in and follows it out. */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: colours.sheet,
            clipPath: open ? "inset(0 0 0 0)" : SHUT[from] || SHUT.top,
            transition: moving ? `clip-path ${wipe}s ${WIPE_EASE} ${open ? 0 : wipe * 0.16}s` : undefined,
          }}
        />
        <div
          className="absolute inset-0 flex flex-col justify-between overflow-hidden px-[max(1.25rem,5cqw)] pt-[max(4.75rem,9cqh)] pb-[max(1.25rem,4cqh)]"
          style={{
            background: colours.ground,
            color: colours.ink,
            clipPath: open ? "inset(0 0 0 0)" : SHUT[from] || SHUT.top,
            transition: moving ? `clip-path ${wipe}s ${WIPE_EASE} ${open ? wipe * 0.16 : 0}s` : undefined,
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-[20cqw] -bottom-[35cqh] size-[70cqw] rounded-full opacity-60"
            style={{ background: `radial-gradient(closest-side, ${mix(colours.glow, 42, "transparent")}, transparent)` }}
          />
          <ul className="relative grid font-pack-display tracking-display" style={{ fontSize: size }}>
            {items.map((item, i) => {
              const lit = hot === i
              const letters = Array.from(item.label)
              return (
                <li key={`${item.href}-${i}`} className="flex">
                  <a
                    href={item.href}
                    className={cn("relative block rounded-sm", ring)}
                    onClick={() => close(false)}
                    onPointerEnter={() => setHot(i)}
                    onPointerLeave={() => setHot(null)}
                    onFocus={() => setHot(i)}
                    onBlur={() => setHot(null)}
                  >
                    <span className="sr-only">{item.label}</span>
                    <span aria-hidden="true" className="block overflow-hidden">
                      <span
                        className="flex items-center leading-[1.18]"
                        style={{
                          opacity: hot !== null && !lit ? 0.38 : 1,
                          transform: open || reduced ? "none" : "translateY(108%)",
                          transition: moving
                            ? open
                              ? `transform ${0.75 + wipe * 0.3}s ${RISE_EASE} ${arrive + i * stagger}s, opacity .3s ease`
                              : `transform 0s linear ${settle}, opacity .3s ease`
                            : undefined,
                        }}
                      >
                        <span
                          className="w-[2.6em] shrink-0 text-[max(0.75rem,0.17em)] font-medium tracking-normal tabular-nums"
                          style={{
                            color: colours.hot,
                            opacity: lit ? 1 : 0,
                            transform: lit || reduced ? "none" : "translateX(-0.9em)",
                            transition: moving ? `transform ${roll}s ${RISE_EASE}, opacity ${roll * 0.7}s ease` : undefined,
                          }}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="flex overflow-hidden whitespace-pre">
                          {letters.map((letter, at) => (
                            <span
                              key={at}
                              className="relative block"
                              style={{
                                color: reduced && lit ? colours.hot : undefined,
                                transform: lit && moving ? "translateY(-100%)" : "none",
                                transition: moving ? `transform ${roll}s cubic-bezier(.7,0,.2,1) ${at * roll * 0.06}s` : undefined,
                              }}
                            >
                              {letter}
                              <span className="absolute top-full left-0" style={{ color: colours.hot }}>
                                {letter}
                              </span>
                            </span>
                          ))}
                        </span>
                        <svg
                          viewBox="0 0 24 24"
                          className="ml-[0.18em] size-[0.5em] shrink-0 fill-none"
                          style={{
                            stroke: colours.hot,
                            opacity: lit ? 1 : 0,
                            transform: lit || reduced ? "none" : "translate(-0.35em, 0.35em)",
                            transition: moving ? `transform ${roll}s ${RISE_EASE} ${roll * 0.25}s, opacity ${roll * 0.6}s ease ${roll * 0.25}s` : undefined,
                          }}
                        >
                          <path d="M6 18 18 6M8 6h10v10" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>

          <div
            className="relative flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-t pt-[max(0.75rem,2.4cqh)] text-[clamp(0.8125rem,1.9cqw,1rem)]"
            style={{
              borderColor: mix(colours.ink, 22, "transparent"),
              opacity: open ? 1 : 0,
              transform: open || reduced ? "none" : "translateY(14px)",
              transition: moving
                ? open
                  ? `opacity .6s ease ${arrive + count * stagger + 0.15}s, transform .8s ${RISE_EASE} ${arrive + count * stagger + 0.15}s`
                  : `opacity 0s linear ${settle}, transform 0s linear ${settle}`
                : undefined,
            }}
          >
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {secondary.map((item) => (
                <li key={item.href}>
                  <a href={item.href} onClick={() => close(false)} className={cn("rounded-sm underline decoration-1 underline-offset-4", ring)}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <p style={{ color: colours.soft }}>
              {contact.map((line) => (
                <span key={line} className="block sm:text-right">
                  {line}
                </span>
              ))}
            </p>
          </div>
        </div>
      </nav>
    </div>
  )
}
