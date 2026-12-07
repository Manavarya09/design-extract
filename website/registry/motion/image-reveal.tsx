"use client"

// designlang motion: Image reveal.
// Written for the library; no third-party code.
// A picture is uncovered by a slow wipe while it settles: its frame is cut
// open from one edge with clip-path, and inside the frame the picture starts
// enlarged and eases back to its own size over a little longer. The two
// together read as a shutter opening on something already moving. It is
// covered again faster, toward the same edge. Nothing changes size in the
// layout: only clip-path and scale are animated, in CSS transitions, so it
// can be turned round mid-flight. With reduced motion it fades and nothing
// is wiped or scaled.

import * as React from "react"

import { cn } from "@/lib/utils"

export type ImageRevealProps = {
  /** Whether it is shown. */
  show: boolean
  /** The picture. It should fill the frame. */
  children: React.ReactNode
  /** Milliseconds for the wipe. */
  duration?: number
  /** Milliseconds to cover it again. Keep it under the wipe. */
  exitDuration?: number
  /** The curve of the wipe, as CSS. */
  easing?: string
  /** The size the picture starts at, where 1 is its own size. */
  zoom?: number
  /** The edge the opening starts from. */
  edge?: "bottom" | "top" | "left" | "right"
  /** Give the frame its size here. */
  className?: string
}

const SHUT = {
  bottom: "inset(100% 0 0 0)",
  top: "inset(0 0 100% 0)",
  left: "inset(0 100% 0 0)",
  right: "inset(0 0 0 100%)",
}

export function ImageReveal({ show, children, duration = 1400, exitDuration = 600, easing = "cubic-bezier(0.16, 1, 0.3, 1)", zoom = 1.25, edge = "bottom", className }: ImageRevealProps) {
  return (
    <div
      data-state={show ? "open" : "closed"}
      data-motion-track=""
      style={{ "--in": `${duration}ms`, "--settle": `${Math.round(duration * 1.3)}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--zoom": String(zoom), "--shut": SHUT[edge] } as React.CSSProperties}
      className={cn(
        "group/reveal overflow-hidden [clip-path:var(--shut)] transition-[clip-path,opacity] duration-(--out) ease-[cubic-bezier(0.7,0,0.84,0)]",
        "data-[state=open]:[clip-path:inset(0_0_0_0)] data-[state=open]:duration-(--in) data-[state=open]:ease-(--ease)",
        "motion-reduce:[clip-path:inset(0_0_0_0)] motion-reduce:opacity-0 motion-reduce:duration-150 motion-reduce:ease-linear motion-reduce:data-[state=open]:opacity-100",
        className
      )}
    >
      <div className="size-full scale-(--zoom) transition-[scale] duration-(--out) ease-linear will-change-transform group-data-[state=open]/reveal:scale-100 group-data-[state=open]/reveal:duration-(--settle) group-data-[state=open]/reveal:ease-(--ease) motion-reduce:scale-100 motion-reduce:transition-none">
        {children}
      </div>
    </div>
  )
}
