"use client"

// designlang motion: Full-screen menu.
// Written for the library; no third-party code.
// A menu that takes over the whole view. A sheet in the page's inverse
// colours is drawn down from the top edge with clip-path, on a slow
// ease-in-out, and once it is most of the way down the links rise out of
// their own masks one after another. Closing is quicker: the links drop away
// together and the sheet is drawn back up. The sheet and the links never
// change size or place in the layout: only clip-path, translate and opacity
// are animated, in CSS transitions, so it turns round mid-flight. While it
// is closed the menu is inert. Escape closes it. Focus is never moved: the
// button that opens it stays on top and becomes the button that closes it.
// With reduced motion the sheet fades and the links do not move.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useReducedMotion } from "./lib/motion"

export type MenuItem = { label: string; href: string; note?: string }

export type MenuOverlayProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: MenuItem[]
  /** The menu's name, for screen readers. */
  label?: string
  /** A line at the foot of the sheet. */
  footer?: React.ReactNode
  /** Milliseconds for the sheet to come down. */
  duration?: number
  /** Milliseconds for it to go back up. Keep it under the way down. */
  exitDuration?: number
  /** Milliseconds between one link rising and the next. */
  stagger?: number
  /** The curve of the sheet, as CSS. A slow start and a slow end. */
  easing?: string
  id?: string
  /** It fills its nearest positioned parent. */
  className?: string
}

export function MenuOverlay({ open, onOpenChange, items, label = "Menu", footer, duration = 900, exitDuration = 600, stagger = 70, easing = "cubic-bezier(0.76, 0, 0.24, 1)", id, className }: MenuOverlayProps) {
  const reduced = useReducedMotion()
  React.useEffect(() => {
    if (!open) return
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false)
    }
    document.addEventListener("keydown", key)
    return () => document.removeEventListener("keydown", key)
  }, [open, onOpenChange])
  const state = open ? "open" : "closed"
  return (
    <nav
      id={id}
      aria-label={label}
      inert={!open}
      data-state={state}
      data-motion-track=""
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing } as React.CSSProperties}
      className={cn(
        "absolute inset-0 flex flex-col justify-between bg-foreground p-8 text-background [clip-path:inset(0_0_100%_0)] transition-[clip-path,opacity] duration-(--out) ease-(--ease)",
        "data-[state=open]:[clip-path:inset(0_0_0_0)] data-[state=open]:duration-(--in)",
        "motion-reduce:[clip-path:inset(0_0_0_0)] motion-reduce:opacity-0 motion-reduce:duration-150 motion-reduce:ease-linear motion-reduce:data-[state=open]:opacity-100",
        className
      )}
    >
      <ul className="mt-14">
        {items.map((item, i) => (
          <li key={item.href} className="-mb-[0.14em] overflow-hidden pb-[0.14em]">
            <a
              href={item.href}
              data-state={state}
              style={{ transitionDelay: `${open && !reduced ? Math.round(duration * 0.45) + i * stagger : 0}ms` }}
              className={cn(
                "flex translate-y-[125%] items-baseline justify-between gap-6 font-pack-display text-[2.6rem] leading-[1.12] tracking-display transition-[translate,opacity] duration-200 ease-in will-change-transform",
                "rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-background",
                "data-[state=closed]:opacity-0 data-[state=open]:translate-y-0 data-[state=open]:[transition:translate_var(--in)_cubic-bezier(0.16,1,0.3,1)]",
                "motion-reduce:translate-y-0 motion-reduce:transition-none motion-reduce:data-[state=closed]:opacity-100 motion-reduce:data-[state=open]:transition-none"
              )}
            >
              <span>{item.label}</span>
              {item.note ? <span className="font-pack-body text-sm tracking-normal opacity-70">{item.note}</span> : null}
            </a>
          </li>
        ))}
      </ul>
      {footer ? <div className="text-sm opacity-70">{footer}</div> : null}
    </nav>
  )
}
