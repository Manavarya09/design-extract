"use client"

// designlang motion: Button loading.
// Written for the library; no third-party code.
// A button whose label gives way to a spinner while its work is under way,
// and comes back when the work is done. The label never leaves the layout: it
// fades and shrinks a little where it stands, so the button keeps its width
// and nothing beside it shifts. The spinner arrives on top of it, from half
// size. Both are CSS transitions, so finishing early turns them round from
// where they are. The button stays focusable while it is busy (it is marked
// busy and ignores presses, it is not disabled), and a status line tells
// screen readers what it is doing. With reduced motion the swap is a plain
// fade and the turning ring is replaced by three dots that breathe in opacity.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type LoadingButtonProps = Omit<React.ComponentProps<"button">, "type"> & {
  /** True while the work is under way. */
  loading?: boolean
  /** What screen readers are told while it is busy. */
  loadingLabel?: string
  /** Milliseconds the label and the spinner take to swap. */
  duration?: number
  /** The curve of the swap, as CSS. */
  easing?: string
  /** Milliseconds the spinner takes to turn once. */
  spin?: number
}

const KEYFRAMES =
  "@keyframes mo-button-loading-turn{to{rotate:1turn}}@keyframes mo-button-loading-breathe{0%,100%{opacity:.3}50%{opacity:1}}"

export function LoadingButton({
  loading = false,
  loadingLabel = "Working",
  duration = 150,
  easing = "cubic-bezier(0, 0, 0, 1)",
  spin = 700,
  className,
  style,
  onClick,
  children,
  ...props
}: LoadingButtonProps) {
  const spinner = React.useRef<HTMLSpanElement>(null)
  const { mounted, state } = usePresence(loading, spinner)

  return (
    <>
      <style href="mo-button-loading" precedence="medium">{KEYFRAMES}</style>
      <button
        {...props}
        type="button"
        aria-busy={loading || undefined}
        aria-disabled={loading || props["aria-disabled"] || undefined}
        onClick={(event) => {
          // Busy: the press is taken and nothing is done twice.
          if (loading) return event.preventDefault()
          onClick?.(event)
        }}
        style={{ "--mo-duration": `${duration}ms`, "--mo-easing": easing, "--mo-spin": `${spin}ms`, ...style } as React.CSSProperties}
        className={cn(
          "relative inline-flex h-10 cursor-pointer items-center justify-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-busy:cursor-progress",
          className
        )}
      >
        {/* The label keeps its place, so the width cannot change. */}
        <span
          data-motion-track=""
          className={cn(
            "inline-flex items-center gap-2 transition-[opacity,scale] duration-(--mo-duration) ease-(--mo-easing)",
            "motion-reduce:scale-100 motion-reduce:transition-[opacity] motion-reduce:duration-[min(var(--mo-duration),150ms)]",
            loading ? "scale-95 opacity-0" : "scale-100 opacity-100"
          )}
        >
          {children}
        </span>
        {mounted ? (
          <span
            ref={spinner}
            data-state={state}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 grid place-items-center transition-[opacity,scale] duration-(--mo-duration) ease-(--mo-easing)",
              "starting:scale-50 starting:opacity-0 data-[state=closed]:scale-50 data-[state=closed]:opacity-0",
              "motion-reduce:transition-[opacity] motion-reduce:duration-[min(var(--mo-duration),150ms)] motion-reduce:starting:scale-100 motion-reduce:data-[state=closed]:scale-100"
            )}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4 animate-[mo-button-loading-turn_var(--mo-spin)_linear_infinite] motion-reduce:hidden">
              <circle cx="8" cy="8" r="6" opacity="0.3" />
              <path d="M14 8a6 6 0 0 0-6-6" />
            </svg>
            {/* Reduced motion: nothing turns. Three dots breathe instead. */}
            <span className="hidden gap-1 motion-reduce:flex">
              {[0, 1, 2].map((i) => (
                <span key={i} style={{ animationDelay: `${i * 160}ms` }} className="size-1 rounded-full bg-current opacity-30 motion-reduce:animate-[mo-button-loading-breathe_1200ms_ease-in-out_infinite]" />
              ))}
            </span>
          </span>
        ) : null}
      </button>
      <span role="status" className="sr-only">
        {loading ? loadingLabel : ""}
      </span>
    </>
  )
}
