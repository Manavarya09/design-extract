"use client"

// Written for this library by the designlang author; no third-party code.
// designlang effects: Tucking bar. Reworked from one of our own sites.
// A top bar that floats over the page as a wide pill. Once the page has
// scrolled a little it tucks: the two ends of the pill slide in, it rides a
// few pixels higher and its contents close up. Where there is no room for the
// links they move into a blurred sheet behind a menu button whose three lines
// cross into an X. Nothing but transform and opacity moves.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion } from "./lib/fx"

export type TuckingBarLink = { label: string; href: string }

export type TuckingBarProps = {
  /** The name or mark at the left end. */
  brand?: React.ReactNode
  /** Where the brand links to. */
  home?: string
  /** The links in the middle, and in the sheet on a narrow bar. */
  links?: TuckingBarLink[]
  /** The button at the right end. Null leaves it out. */
  action?: TuckingBarLink | null
  /** How far the page scrolls before the bar tucks, in pixels. */
  tuckAfter?: number
  /** The share of its width the bar keeps once tucked. 1 never narrows. */
  tuck?: number
  /** Seconds the tuck takes. */
  duration?: number
  /** The widest the bar gets, in pixels. */
  width?: number
  /** Links in the bar, a menu button with a sheet, or whichever fits. */
  layout?: "auto" | "links" | "menu"
  /** Blur what passes behind the bar and the sheet. */
  glass?: boolean
  /** Shown at the foot of the sheet, under the links. */
  menuExtra?: React.ReactNode
  /** Accessible name of the navigation. */
  label?: string
  className?: string
}

const DEFAULT_LINKS: TuckingBarLink[] = [
  { label: "How it works", href: "#how" },
  { label: "Pricing", href: "#pricing" },
  { label: "For clinics", href: "#clinics" },
  { label: "Questions", href: "#questions" },
]

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const SPRING = "cubic-bezier(0.68, -0.4, 0.27, 1.4)"
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

// Which parts show at which width. The names are whole so the stylesheet finds them.
const SHOW = {
  auto: { links: "hidden @[52rem]:flex", wide: "hidden @[52rem]:inline-flex", narrow: "@[52rem]:hidden" },
  links: { links: "flex", wide: "inline-flex", narrow: "hidden" },
  menu: { links: "hidden", wide: "hidden", narrow: "" },
}

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

function Mark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0">
      <rect width="24" height="24" rx="7" fill="var(--primary)" />
      <path d="M7 15.5c2.2 2 7.8 2 10 0M12 6.5v7" fill="none" stroke="var(--primary-foreground)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function TuckingBar({
  brand,
  home = "#top",
  links = DEFAULT_LINKS,
  action = { label: "Book a visit", href: "#book" },
  tuckAfter = 40,
  tuck = 0.78,
  duration = 0.5,
  width = 880,
  layout = "auto",
  glass = true,
  menuExtra,
  label = "Main",
  className,
}: TuckingBarProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const scroller = React.useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()
  const sheetId = React.useId()
  const [tucked, setTucked] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const [room, setRoom] = React.useState(0)
  // An open menu needs the whole bar, even part of the way down the page.
  const slim = tucked && !open
  const show = SHOW[layout] || SHOW.auto

  // One read of the scroll position per scroll event, and a state change only
  // when the answer changes. Sizes are read on resize, never while scrolling.
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const box = scrollParent(el)
    scroller.current = box
    const target: HTMLElement | Window = box || window
    const read = () => setTucked((box ? box.scrollTop : window.scrollY) > tuckAfter)
    const fit = () => {
      setRoom(box ? box.clientHeight : window.innerHeight)
      // The menu button has gone because the bar grew: the sheet goes with it.
      if (button.current && button.current.offsetParent === null) setOpen(false)
    }
    read()
    fit()
    target.addEventListener("scroll", read, { passive: true })
    window.addEventListener("resize", fit)
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit)
    observer?.observe(box || el)
    return () => {
      target.removeEventListener("scroll", read)
      window.removeEventListener("resize", fit)
      observer?.disconnect()
    }
  }, [tuckAfter])

  // While the sheet is open the page behind holds still.
  React.useEffect(() => {
    if (!open) return
    const held = scroller.current || document.body
    const before = held.style.overflowY
    held.style.overflowY = "hidden"
    return () => {
      held.style.overflowY = before
    }
  }, [open])

  const close = (refocus = false) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }

  const keep = clamp(tuck, 0.4, 1)
  // How far each end of the pill comes in, as a length the stylesheet works out.
  const inward = `calc(min(100cqw - 2rem, ${width}px) * ${((1 - keep) / 2).toFixed(4)})`
  const time = reduced ? "0s" : `${duration}s`
  const moving = "transition-[transform,opacity] motion-reduce:transition-none"
  const timing: React.CSSProperties = { transitionDuration: time, transitionTimingFunction: EASE }
  const end = (side: -1 | 1): React.CSSProperties => ({
    ...timing,
    transformOrigin: side === 1 ? "left center" : "right center",
    transform: slim ? `translateX(calc(${inward} * ${side})) scale(0.96)` : "none",
  })
  const surface = (share: number) => `color-mix(in oklab, var(--card) ${glass ? share : 100}%, transparent)`
  const half = (side: -1 | 1): React.CSSProperties => ({
    ...timing,
    transform: slim ? `translateX(calc(${inward} * ${side}))` : "none",
    background: surface(slim ? 78 : 88),
    backdropFilter: glass ? "blur(18px) saturate(1.4)" : undefined,
    WebkitBackdropFilter: glass ? "blur(18px) saturate(1.4)" : undefined,
    boxShadow: "0 16px 36px -20px color-mix(in oklab, var(--primary) 60%, transparent)",
  })
  const rise = (i: number): React.CSSProperties => ({
    transitionDuration: time,
    transitionTimingFunction: EASE,
    transitionDelay: open && !reduced ? `${80 + i * 55}ms` : "0ms",
    transform: open ? "none" : "translateY(12px)",
    opacity: open ? 1 : 0,
  })
  const line = "absolute left-1/2 top-1/2 -ml-[9px] -mt-px block h-0.5 w-[18px] rounded-full bg-background transition-[transform,opacity] duration-500 motion-reduce:transition-none"

  return (
    <div
      ref={root}
      className={cn("@container sticky top-0 z-40 h-0 w-full text-foreground", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation()
          close(true)
        }
      }}
      onBlur={(event) => {
        // Tabbing on past the last link leaves the menu, so it closes.
        if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) close()
      }}
    >
      {/* The page softens behind the open sheet; a press on it closes the sheet. */}
      <div
        aria-hidden="true"
        onClick={() => close()}
        className={cn("absolute inset-x-0 top-0 transition-opacity duration-300 motion-reduce:transition-none", show.narrow, open ? "opacity-100" : "pointer-events-none opacity-0")}
        style={{
          height: room,
          background: "color-mix(in oklab, var(--background) 55%, transparent)",
          backdropFilter: glass ? "blur(10px)" : undefined,
          WebkitBackdropFilter: glass ? "blur(10px)" : undefined,
        }}
      />

      <header className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
        <div
          className={cn("pointer-events-auto relative h-14 w-full", moving)}
          style={{ ...timing, maxWidth: width, transform: slim ? "translateY(-6px)" : "none" }}
        >
          {/* The pill is drawn as two halves that meet in the middle, so it can
              narrow by sliding its ends in and keep its round corners. */}
          <div aria-hidden="true" className="pointer-events-none absolute -inset-y-12 -left-12 right-1/2 overflow-hidden">
            <div className={cn("absolute left-12 top-12 h-14 w-[calc(200%-6rem)] rounded-full border border-border", moving)} style={half(1)} />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute -inset-y-12 left-1/2 -right-12 overflow-hidden">
            <div className={cn("absolute right-12 top-12 h-14 w-[calc(200%-6rem)] rounded-full border border-border", moving)} style={half(-1)} />
          </div>

          <nav aria-label={label} className="relative flex h-full items-center justify-between gap-4 pr-2 pl-5">
            <a
              href={home}
              onClick={() => close()}
              className={cn("flex items-center gap-2 rounded-full text-base font-semibold tracking-tight", moving, FOCUS)}
              style={end(1)}
            >
              {brand ?? (
                <>
                  <Mark />
                  Harbor
                </>
              )}
            </a>

            <ul className={cn("items-center gap-6 text-sm font-medium", moving, show.links)} style={{ ...timing, transform: slim ? "scale(0.96)" : "none" }}>
              {links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={cn("rounded-sm text-muted-foreground transition-colors motion-reduce:transition-none hover:text-foreground", FOCUS)}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>

            <div className={cn("flex items-center", moving)} style={end(-1)}>
              {action ? (
                <a href={action.href} className={cn("h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground", show.wide, FOCUS)}>
                  {action.label}
                </a>
              ) : null}
              <button
                ref={button}
                type="button"
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
                aria-controls={sheetId}
                onClick={() => setOpen((was) => !was)}
                className={cn("relative size-10 rounded-full bg-foreground", show.narrow, FOCUS)}
              >
                <span aria-hidden="true" className={line} style={{ transitionTimingFunction: SPRING, transform: open ? "rotate(45deg)" : "translateY(-6px)" }} />
                <span aria-hidden="true" className={line} style={{ transitionTimingFunction: SPRING, transform: open ? "scaleX(0)" : "none", opacity: open ? 0 : 1 }} />
                <span aria-hidden="true" className={line} style={{ transitionTimingFunction: SPRING, transform: open ? "rotate(-45deg)" : "translateY(6px)" }} />
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* The sheet: the same links, large, arriving one after another. */}
      <div className={cn("pointer-events-none absolute inset-x-4 top-[5.5rem] flex justify-center", show.narrow)}>
        <div className="flex w-full justify-end" style={{ maxWidth: width }}>
          <div
            id={sheetId}
            role="group"
            aria-label={`${label} menu`}
            inert={!open}
            className={cn(
              "pointer-events-auto w-full max-w-md origin-top-right overflow-y-auto overscroll-contain rounded-[28px] border border-border p-3 transition-[transform,opacity,visibility] motion-reduce:transition-none",
              open ? "visible" : "invisible"
            )}
            style={{
              ...timing,
              maxHeight: room ? Math.max(room - 104, 160) : undefined,
              transform: open ? "none" : "scale(0.9)",
              opacity: open ? 1 : 0,
              background: surface(92),
              backdropFilter: glass ? "blur(28px) saturate(1.4)" : undefined,
              WebkitBackdropFilter: glass ? "blur(28px) saturate(1.4)" : undefined,
              boxShadow: "0 30px 80px -34px color-mix(in oklab, var(--primary) 70%, transparent)",
            }}
          >
            <ul className="px-2 pt-1">
              {links.map((link, i) => (
                <li key={link.href} className={cn("border-b border-border last:border-0", moving)} style={rise(i)}>
                  <a href={link.href} onClick={() => close()} className={cn("group flex items-center justify-between gap-4 rounded-lg py-4", FOCUS)}>
                    <span className="text-[1.75rem] leading-none font-semibold tracking-tight">{link.label}</span>
                    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border border-border transition-transform duration-300 motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <svg viewBox="0 0 14 14" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 11 11 3M5 3h6v6" />
                      </svg>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {menuExtra ? (
              <div className={cn("mt-2", moving)} style={rise(links.length)}>
                {menuExtra}
              </div>
            ) : null}
            {action ? (
              <a
                href={action.href}
                onClick={() => close()}
                className={cn("mt-2 flex h-14 items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground", moving, FOCUS)}
                style={rise(links.length + 1)}
              >
                {action.label}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
