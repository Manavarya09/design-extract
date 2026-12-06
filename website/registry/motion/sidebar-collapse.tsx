"use client"

// designlang motion: Sidebar collapse.
// Written for the library; no third-party code.
// An app sidebar that narrows to a rail of icons and opens again. The labels
// fade out in the first 100ms, before the edge reaches them, and fade back in
// once there is room; the icons never move. This one animates a layout
// property on purpose (the meta file says "layout": true): the sidebar's
// width. The content beside it has to reflow as it gains the space, with
// text wrapping again and whatever is right-aligned staying at the right
// edge, and a transform cannot do that without stretching or sliding things
// that should stay still. It is one CSS transition, so pressing the button
// again mid-flight turns it round from where it is. With reduced motion the
// width changes at once and the labels fade.

import * as React from "react"

import { cn } from "@/lib/utils"

export type SidebarItem = { id: string; label: string; icon: React.ReactNode }

export type SidebarCollapseProps = {
  items: SidebarItem[]
  /** The current item's id. */
  current?: string
  onSelect?: (id: string) => void
  /** Whether it is narrowed to icons, when you hold the state yourself. */
  collapsed?: boolean
  /** Narrowed at the start, when you do not. */
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** What sits beside the sidebar. */
  children: React.ReactNode
  /** Milliseconds the width takes. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Milliseconds the labels take to fade out. */
  labelFade?: number
  /** The open width, in rem. */
  width?: number
  /** The name of the navigation for screen readers. */
  label?: string
  className?: string
}

export function SidebarCollapse({ items, current, onSelect, collapsed, defaultCollapsed = false, onCollapsedChange, children, duration = 220, easing = "cubic-bezier(0.2, 0, 0, 1)", labelFade = 100, width = 11, label = "Main", className }: SidebarCollapseProps) {
  const [own, setOwn] = React.useState(defaultCollapsed)
  const narrow = collapsed ?? own
  const toggle = () => {
    if (collapsed === undefined) setOwn(!narrow)
    onCollapsedChange?.(!narrow)
  }
  const fade = Math.min(labelFade, duration)
  // Out: at once. In: over the second half, when there is room for the words.
  const words = cn(
    "transition-opacity ease-linear motion-reduce:delay-0 motion-reduce:duration-100",
    narrow ? "opacity-0 duration-(--sc-fade)" : "opacity-100 delay-(--sc-wait) duration-(--sc-rest)"
  )
  const row = "flex h-9 w-full min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-button px-2.5 text-left text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
  return (
    <div
      className={cn("flex overflow-hidden rounded-card border border-border bg-card text-card-foreground", className)}
      style={{ "--sc-open": `${width}rem`, "--sc-time": `${duration}ms`, "--sc-ease": easing, "--sc-fade": `${fade}ms`, "--sc-wait": `${Math.round(duration / 2)}ms`, "--sc-rest": `${Math.round(duration / 2)}ms` } as React.CSSProperties}
    >
      <nav
        aria-label={label}
        data-motion-track=""
        className={cn("shrink-0 overflow-hidden border-r border-border bg-muted transition-[width] duration-(--sc-time) ease-(--sc-ease) motion-reduce:transition-none", narrow ? "w-14" : "w-(--sc-open)")}
      >
        {/* The icons are pinned to the left and the words cannot wrap, so nothing inside moves while the edge travels. */}
        <div className="grid gap-1 p-2">
          <button type="button" aria-expanded={!narrow} aria-label={narrow ? "Open sidebar" : "Collapse sidebar"} onClick={toggle} className={cn(row, "text-muted-foreground hover:text-foreground")}>
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0">
              <path d="M4.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15V5a1.5 1.5 0 0 1 1.5-1.5zM7.5 3.5v13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className={words}>Collapse</span>
          </button>
          {items.map((item) => {
            const on = item.id === current
            return (
              <button key={item.id} type="button" aria-current={on ? "page" : undefined} onClick={() => onSelect?.(item.id)} className={cn(row, on ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center">
                  {item.icon}
                </span>
                <span className={words}>{item.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
