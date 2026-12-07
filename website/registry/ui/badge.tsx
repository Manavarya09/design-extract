// designlang UI: badge.
// Written for the library; no third-party code. A status label in four looks,
// three sizes and two shapes, with an optional dot or icon in front, a
// removable form whose remove button is labelled, and a count form that caps
// at a maximum and still tells a screen reader the real number.

import * as React from "react"

import { cn } from "@/lib/utils"

const variants = {
  solid: "bg-primary text-primary-foreground",
  inverted: "bg-foreground text-background",
  outline: "border border-input text-foreground",
  subtle: "border border-border bg-card text-card-foreground",
}

const sizes = {
  sm: "h-5 gap-1 px-1.5 text-[0.6875rem]",
  md: "h-6 gap-1.5 px-2 text-xs",
  lg: "h-7 gap-1.5 px-2.5 text-[0.8125rem]",
}

const shapes = {
  pill: "rounded-full",
  tag: "rounded-[min(var(--radius-button),0.5rem)]",
}

export type BadgeProps = Omit<React.ComponentProps<"span">, "children"> & {
  children: React.ReactNode
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  shape?: keyof typeof shapes
  /** A dot before the label: filled, a hollow ring, or filled with a slow ping. */
  dot?: boolean | "solid" | "ring" | "live"
  /** A small icon before the label. It is hidden from screen readers. */
  icon?: React.ReactNode
  /** Adds a remove button after the label. */
  onRemove?: () => void
  /** What the remove button is called. Defaults to "Remove" plus the label. */
  removeLabel?: string
}

export function Badge({
  variant = "subtle",
  size = "md",
  shape = "pill",
  dot,
  icon,
  onRemove,
  removeLabel,
  className,
  children,
  ...props
}: BadgeProps) {
  const kind = dot === true ? "solid" : dot
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      className={cn(
        "inline-flex max-w-full shrink-0 items-center whitespace-nowrap font-medium leading-none [&_svg]:size-3 [&_svg]:shrink-0",
        variants[variant],
        sizes[size],
        shapes[shape],
        className
      )}
      {...props}
    >
      {kind ? (
        <span
          aria-hidden="true"
          data-slot="badge-dot"
          className="relative grid size-2 shrink-0 place-items-center"
        >
          {kind === "live" ? (
            <span className="absolute inset-0 rounded-full bg-current opacity-60 motion-safe:animate-ping" />
          ) : null}
          <span
            className={cn(
              "relative rounded-full",
              kind === "ring"
                ? "size-2 border-[1.5px] border-current"
                : "size-1.5 bg-current"
            )}
          />
        </span>
      ) : null}
      {icon ? (
        <span aria-hidden="true" data-slot="badge-icon" className="-ml-px grid place-items-center">
          {icon}
        </span>
      ) : null}
      <span className="truncate">{children}</span>
      {onRemove ? (
        <button
          type="button"
          data-slot="badge-remove"
          onClick={onRemove}
          aria-label={
            removeLabel ??
            (typeof children === "string" ? `Remove ${children}` : "Remove")
          }
          className="relative -mr-1 grid size-4 shrink-0 place-items-center rounded-full after:absolute after:-inset-1.5 hover:bg-current/15 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="m3.5 3.5 5 5m0-5-5 5" />
          </svg>
        </button>
      ) : null}
    </span>
  )
}

export type CountBadgeProps = Omit<React.ComponentProps<"span">, "children"> & {
  count: number
  /** Counts above this show as "99+". */
  max?: number
  /** What is being counted, for screen readers: "unread", "on the waiting list". */
  label?: string
  variant?: keyof typeof variants
  size?: "sm" | "md"
}

export function CountBadge({
  count,
  max = 99,
  label,
  variant = "solid",
  size = "md",
  className,
  ...props
}: CountBadgeProps) {
  const shown = count > max ? `${max}+` : String(count)
  return (
    <span
      data-slot="count-badge"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-medium leading-none tabular-nums",
        size === "sm"
          ? "h-4 min-w-4 px-1 text-[0.625rem]"
          : "h-5 min-w-5 px-1.5 text-[0.6875rem]",
        variants[variant],
        className
      )}
      {...props}
    >
      <span aria-hidden={label || count > max ? true : undefined}>{shown}</span>
      {label || count > max ? (
        <span className="sr-only">
          {count}
          {label ? ` ${label}` : ""}
        </span>
      ) : null}
    </span>
  )
}
