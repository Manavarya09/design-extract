"use client"

// designlang motion: Slow zoom card.
// Written for the library; no third-party code.
// A card whose picture breathes: on hover or keyboard focus the picture
// grows a little inside its frame, slowly, on a long soft ease-out, and a
// "View" label slides in beside the title. Moving away lets it sink back,
// a little faster. The frame does not change size, so the grid around it is
// still. Only scale, translate and opacity are animated, in CSS transitions,
// so it turns round from wherever it has got to. With reduced motion the
// picture stays its size and the label simply appears.

import * as React from "react"

import { cn } from "@/lib/utils"

export type ZoomCardProps = {
  href: string
  /** The card's name. */
  title: string
  /** A second line under the name. */
  note?: string
  /** The words that slide in on hover. */
  action?: string
  /** The picture. It should fill its frame. */
  media: React.ReactNode
  /** Milliseconds the picture takes to grow. */
  duration?: number
  /** Milliseconds it takes to sink back. */
  exitDuration?: number
  /** The size it grows to, where 1 is its own size. */
  zoom?: number
  /** The curve, as CSS. A long, soft ease-out. */
  easing?: string
  className?: string
}

export function ZoomCard({ href, title, note, action = "View", media, duration = 1400, exitDuration = 900, zoom = 1.08, easing = "cubic-bezier(0.22, 1, 0.36, 1)", className }: ZoomCardProps) {
  return (
    <a
      href={href}
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--zoom": String(zoom) } as React.CSSProperties}
      className={cn("group/zoom block rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring", className)}
    >
      <span className="block aspect-[4/5] overflow-hidden rounded-card bg-muted">
        <span
          data-motion-track=""
          className="block size-full transition-[scale] duration-(--out) ease-(--ease) will-change-transform group-hover/zoom:scale-(--zoom) group-hover/zoom:duration-(--in) group-focus-visible/zoom:scale-(--zoom) group-focus-visible/zoom:duration-(--in) motion-reduce:transition-none motion-reduce:group-hover/zoom:scale-100 motion-reduce:group-focus-visible/zoom:scale-100"
        >
          {media}
        </span>
      </span>
      <span className="mt-3 flex items-baseline justify-between gap-4 overflow-hidden">
        <span className="min-w-0 truncate text-sm font-medium">{title}</span>
        <span className="flex shrink-0 -translate-x-2 items-center gap-1.5 text-sm opacity-0 transition-[translate,opacity] duration-300 ease-(--ease) group-hover/zoom:translate-x-0 group-hover/zoom:opacity-100 group-hover/zoom:duration-500 group-focus-visible/zoom:translate-x-0 group-focus-visible/zoom:opacity-100 group-focus-visible/zoom:duration-500 motion-reduce:translate-x-0 motion-reduce:transition-none">
          {action}
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
            <path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </span>
      {note ? <span className="mt-0.5 block truncate text-sm text-muted-foreground">{note}</span> : null}
    </a>
  )
}
