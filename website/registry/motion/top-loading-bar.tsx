"use client"

// designlang motion: Top loading bar.
// Written for the library; no third-party code.
// A thin bar along the top edge while the next page loads. Nobody knows how
// long the load will take, so the bar does not pretend to: it runs quickly to
// about 30%, then creeps ever more slowly toward 90% and waits there. When
// the page arrives it finishes the distance in 200ms and fades. It is one CSS
// transition on scale with a linear() curve for the creep, so finishing early
// carries on from wherever the bar is. The bar is in the page only while it
// is wanted. Place it with a class: it sits at the top of its nearest
// positioned parent, or add "fixed" for the whole page. With reduced motion
// nothing creeps: a full-width bar breathes in opacity until the page is in.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type TopLoadingBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** True while the next page is loading. */
  loading: boolean
  /** Milliseconds the creep to 90% is spread over. About 30% is reached in the first 6% of it. */
  crawl?: number
  /** Milliseconds the bar takes to finish once the page has arrived. */
  duration?: number
  /** Milliseconds the finished bar takes to fade. */
  exitDuration?: number
  /** The bar's name for screen readers. */
  label?: string
}

// Fast to a third of the way, then slower and slower: the last tenth takes over a quarter of the time.
const CREEP = "linear(0, 0.2 2%, 0.333 6%, 0.453 12%, 0.589 20%, 0.724 30%, 0.843 42%, 0.932 56%, 0.983 72%, 1)"
const KEYFRAMES = "@keyframes mo-top-loading-bar-breathe{0%,100%{opacity:1}50%{opacity:.35}}"

export function TopLoadingBar({ loading, crawl = 5000, duration = 200, exitDuration = 200, label = "Loading the page", className, style, ...props }: TopLoadingBarProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(loading, ref)
  // A load that starts while the last bar is still fading gets a bar of its own, from the left.
  const [run, setRun] = React.useState(0)
  const [was, setWas] = React.useState(loading)
  if (was !== loading) {
    setWas(loading)
    if (loading) setRun(run + 1)
  }

  return (
    <>
      <style href="mo-top-loading-bar" precedence="medium">{KEYFRAMES}</style>
      {mounted ? (
        <div
          {...props}
          key={run}
          ref={ref}
          role="progressbar"
          aria-label={label}
          aria-valuetext={loading ? "Loading" : "Loaded"}
          data-state={state}
          data-motion-track=""
          style={{ "--mo-crawl": `${crawl}ms`, "--mo-creep": CREEP, "--mo-finish": `${duration}ms`, "--mo-fade": `${exitDuration}ms`, ...style } as React.CSSProperties}
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 origin-left bg-primary",
            // Loading: creep toward nine tenths.
            "scale-x-90 [transition:scale_var(--mo-crawl)_var(--mo-creep)] starting:scale-x-0",
            // Loaded: finish the distance, then fade.
            "data-[state=closed]:scale-x-100 data-[state=closed]:opacity-0 data-[state=closed]:[transition:scale_var(--mo-finish)_ease-out,opacity_var(--mo-fade)_linear_var(--mo-finish)]",
            // Reduced motion: full width, breathing, then a short fade.
            "motion-reduce:scale-x-100 motion-reduce:animate-[mo-top-loading-bar-breathe_1600ms_ease-in-out_infinite] motion-reduce:[transition:opacity_min(var(--mo-fade),150ms)_linear] motion-reduce:starting:scale-x-100 motion-reduce:starting:opacity-0",
            "motion-reduce:data-[state=closed]:animate-none motion-reduce:data-[state=closed]:[transition:opacity_min(var(--mo-fade),150ms)_linear]",
            className
          )}
        />
      ) : null}
    </>
  )
}
