// designlang UI: button.
// Built on Radix Slot (MIT) for `asChild`; the rest is written for the
// library, no third-party code. Six looks, four sizes, a loading state that
// keeps the button's width, and slots for an icon before or after the label.

import * as React from "react"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const base =
  "relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-button text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0"

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  inverted: "bg-foreground text-background hover:bg-foreground/85",
  secondary:
    "border border-border bg-card text-card-foreground hover:border-input",
  outline: "border border-input bg-background text-foreground hover:bg-card",
  ghost: "text-foreground hover:bg-card",
  link: "h-auto px-0 text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground",
}

const sizes = {
  sm: "h-8 px-3 text-[0.8125rem]",
  md: "h-10 px-4",
  lg: "h-12 px-6 text-base",
  icon: "size-10",
}

export type ButtonProps = React.ComponentProps<"button"> & {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  /** Shows a spinner over the label and stops clicks. The width does not change. */
  loading?: boolean
  /** What a screen reader hears while loading. */
  loadingLabel?: string
  leading?: React.ReactNode
  trailing?: React.ReactNode
  /** Renders the child element (a link, say) with the button's look. */
  asChild?: boolean
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  loadingLabel = "Working",
  leading,
  trailing,
  asChild = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button"
  return (
    <Comp
      data-slot="button"
      aria-busy={loading || undefined}
      disabled={asChild ? undefined : disabled || loading}
      aria-disabled={asChild && (disabled || loading) ? true : undefined}
      className={cn(
        base,
        variants[variant],
        variant !== "link" && sizes[size],
        className
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          <span
            className={cn(
              "inline-flex items-center gap-2",
              loading && "invisible"
            )}
          >
            {leading}
            {children}
            {trailing}
          </span>
          {loading ? (
            <span className="absolute inset-0 grid place-items-center">
              <Spinner />
              <span className="sr-only">{loadingLabel}</span>
            </span>
          ) : null}
        </>
      )}
    </Comp>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={cn("size-4 motion-safe:animate-spin", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M8 1.5a6.5 6.5 0 1 1-6.5 6.5" />
    </svg>
  )
}
