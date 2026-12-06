"use client"

// designlang motion: Spinner.
// Written for the library; no third-party code.
// A small turning ring for short waits that holds back before it shows. The
// wait is a transition-delay on its opacity: if the answer arrives inside the
// delay the transition is turned round before anything was painted, so a fast
// answer shows nothing at all, and a slow one gets a spinner that fades in.
// It leaves in two thirds of the time it took to arrive and stops turning
// only once it is out of sight. Screen readers are told it is loading after
// the same delay, through a status region that is always in the page. With
// reduced motion nothing turns: three dots breathe in opacity instead.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, usePresence } from "./lib/motion"

export type SpinnerProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** True while the wait is on. */
  loading: boolean
  /** Milliseconds to hold back before showing. A wait shorter than this shows nothing. */
  delay?: number
  /** Milliseconds the fade in takes, once the delay is over. */
  duration?: number
  /** Milliseconds one turn takes. */
  spin?: number
  /** What screen readers are told once it shows. */
  label?: string
}

const KEYFRAMES = "@keyframes mo-spinner-turn{to{rotate:1turn}}@keyframes mo-spinner-breathe{0%,100%{opacity:.3}50%{opacity:1}}"

export function Spinner({ loading, delay = 200, duration = 150, spin = 700, label = "Loading", className, style, ...props }: SpinnerProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  // The ring is in the page only while it is wanted or still fading out.
  const { mounted } = usePresence(loading, ref)
  // The words follow the same delay as the picture.
  const [said, setSaid] = React.useState(false)
  React.useEffect(() => {
    if (!loading) return
    const cancel = after(delay, () => setSaid(true))
    return () => {
      cancel()
      setSaid(false)
    }
  }, [loading, delay])

  return (
    <span
      {...props}
      ref={ref}
      role="status"
      style={{ "--mo-duration": `${duration}ms`, "--mo-delay": `${delay}ms`, "--mo-spin": `${spin}ms`, ...style } as React.CSSProperties}
      className={cn(
        "inline-grid size-4 shrink-0 place-items-center transition-[opacity] ease-out",
        loading
          ? "opacity-100 delay-(--mo-delay) duration-(--mo-duration) motion-reduce:duration-[min(var(--mo-duration),150ms)]"
          : "opacity-0 duration-[calc(var(--mo-duration)*0.66)] motion-reduce:duration-[min(calc(var(--mo-duration)*0.66),150ms)]",
        className
      )}
    >
      <style href="mo-spinner" precedence="medium">{KEYFRAMES}</style>
      {mounted ? (
        <>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="col-start-1 row-start-1 size-full animate-[mo-spinner-turn_var(--mo-spin)_linear_infinite] motion-reduce:hidden">
            <circle cx="8" cy="8" r="6" opacity="0.25" />
            <path d="M14 8a6 6 0 0 0-6-6" />
          </svg>
          {/* Reduced motion: nothing turns. Three dots breathe instead. */}
          <span aria-hidden="true" className="col-start-1 row-start-1 hidden gap-0.5 motion-reduce:flex">
            {[0, 1, 2].map((i) => (
              <span key={i} style={{ animationDelay: `${i * 160}ms` }} className="size-1 rounded-full bg-current opacity-30 motion-reduce:animate-[mo-spinner-breathe_1200ms_ease-in-out_infinite]" />
            ))}
          </span>
        </>
      ) : null}
      <span className="sr-only">{said ? label : ""}</span>
    </span>
  )
}
