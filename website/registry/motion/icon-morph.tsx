"use client"

// designlang motion: Icon morph.
// Written for the library; no third-party code.
// A toggle button whose icon turns into a cross while what it opens is open:
// a menu icon's outer bars meet in the middle and turn 45 degrees each way
// as the middle bar fades, or a plus turns an eighth of a circle. The bars
// are three small elements moved with translate and rotate on one CSS
// transition, so toggling again mid-turn carries on from where the bars are.
// The button keeps its name and says whether it is open. With reduced motion
// the icon changes at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type IconMorphProps = Omit<React.ComponentProps<"button">, "ref" | "children"> & {
  /** Whether what the button opens is open: the icon is a cross while it is. */
  open: boolean
  onOpenChange?: (open: boolean) => void
  /** The icon it starts as. */
  icon?: "menu" | "plus"
  /** The button's name, such as "Menu". It does not change. */
  label: string
  /** Milliseconds the change takes. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
}

const BAR = "absolute top-1/2 left-0 -mt-[0.75px] h-[1.5px] w-full rounded-full bg-current transition-[translate,rotate,opacity,scale] duration-(--t) ease-(--ease) motion-reduce:transition-none"

export function IconMorph({ open, onOpenChange, icon = "menu", label, duration = 200, easing = "ease-in-out", className, style, onClick, ...props }: IconMorphProps) {
  return (
    <button
      type="button"
      {...props}
      aria-label={label}
      aria-expanded={open}
      data-open={open ? "" : undefined}
      style={{ "--t": `${duration}ms`, "--ease": easing, ...style } as React.CSSProperties}
      onClick={(event) => {
        onClick?.(event)
        onOpenChange?.(!open)
      }}
      className={cn(
        "group grid size-10 shrink-0 cursor-pointer place-items-center rounded-button border border-input bg-background text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      <span aria-hidden="true" className="relative block size-4">
        {icon === "plus" ? (
          <>
            <span data-motion-track="" className={cn(BAR, "group-data-open:rotate-45")} />
            <span className={cn(BAR, "rotate-90 group-data-open:rotate-135")} />
          </>
        ) : (
          <>
            <span data-motion-track="" className={cn(BAR, "-translate-y-[4.5px] group-data-open:translate-y-0 group-data-open:rotate-45")} />
            <span className={cn(BAR, "group-data-open:scale-x-0 group-data-open:opacity-0")} />
            <span className={cn(BAR, "translate-y-[4.5px] group-data-open:translate-y-0 group-data-open:-rotate-45")} />
          </>
        )}
      </span>
    </button>
  )
}
