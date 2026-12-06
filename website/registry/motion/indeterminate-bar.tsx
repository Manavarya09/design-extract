"use client"

// designlang motion: Indeterminate bar.
// Written for the library; no third-party code.
// A bar for a wait whose length nobody knows. Two segments cross the track in
// a loop: a long one that eases in and out, and a short one that sets off as
// the first is leaving and slows as it goes, so there is always something on
// its way and the loop has no obvious seam. Each segment is as wide as the
// track and is moved and sized with translate and scale only. The keyframes
// are the library's own. When `active` goes false the bar fades and the loop
// stops once it is out of sight. With reduced motion nothing travels: the
// whole track is filled and breathes in opacity.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type IndeterminateBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What is being waited for, for screen readers. */
  label: string
  /** False once the wait is over: the bar fades out. */
  active?: boolean
  /** Milliseconds one loop takes. */
  duration?: number
  /** The bar's height in pixels. */
  thickness?: number
}

// Where each segment's left edge is (translate) and how long it is (scale), as parts of the track.
const KEYFRAMES = [
  "@keyframes mo-indeterminate-long{0%{translate:-40% 0;scale:.4 1;animation-timing-function:cubic-bezier(.65,0,.35,1)}60%,100%{translate:100% 0;scale:.6 1}}",
  "@keyframes mo-indeterminate-short{0%,45%{translate:-25% 0;scale:.25 1;animation-timing-function:cubic-bezier(.2,.6,.3,1)}100%{translate:100% 0;scale:.1 1}}",
  "@keyframes mo-indeterminate-breathe{0%,100%{opacity:.9}50%{opacity:.35}}",
].join("")
const SEGMENT = "absolute inset-0 origin-left rounded-full bg-primary motion-reduce:hidden"

export function IndeterminateBar({ label, active = true, duration = 1800, thickness = 4, className, style, ...props }: IndeterminateBarProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { mounted } = usePresence(active, ref)

  return (
    <div
      {...props}
      ref={ref}
      role="progressbar"
      aria-label={label}
      aria-hidden={active ? undefined : true}
      data-motion-track=""
      style={{ "--mo-loop": `${duration}ms`, height: thickness, ...style } as React.CSSProperties}
      className={cn(
        "relative w-full overflow-hidden rounded-full bg-foreground/15 transition-[opacity] duration-150 ease-out",
        active ? "opacity-100" : "opacity-0",
        className
      )}
    >
      <style href="mo-indeterminate-bar" precedence="medium">{KEYFRAMES}</style>
      {mounted ? (
        <>
          <span className={cn(SEGMENT, "[scale:0_1] animate-[mo-indeterminate-long_var(--mo-loop)_linear_infinite]")} />
          <span className={cn(SEGMENT, "[scale:0_1] animate-[mo-indeterminate-short_var(--mo-loop)_linear_infinite]")} />
          {/* Reduced motion: a still, full bar that breathes. */}
          <span className="absolute inset-0 hidden rounded-full bg-primary motion-reduce:block motion-reduce:animate-[mo-indeterminate-breathe_1600ms_ease-in-out_infinite]" />
        </>
      ) : null}
    </div>
  )
}
