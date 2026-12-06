// designlang UI: empty state.
// Written for the library; no third-party code. A block for when there is
// nothing to show: a small picture drawn in SVG from the theme's colours, a
// title, one sentence and up to two actions. Three kinds: nothing yet, no
// results for a search, and something went wrong.

import * as React from "react"

import { cn } from "@/lib/utils"

export type EmptyStateAction = {
  label: string
  /** With `href` the action is a link, otherwise a button. */
  href?: string
  onClick?: () => void
}

export type EmptyStateProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** Which picture and tone: nothing yet, no search results, or a failure. */
  variant?: "empty" | "search" | "error"
  title: React.ReactNode
  description?: React.ReactNode
  primaryAction?: EmptyStateAction
  secondaryAction?: EmptyStateAction
  /** Your own picture in place of the drawn one, or `null` for none. */
  illustration?: React.ReactNode
  /** The heading element, so the title fits the page outline. */
  heading?: "h2" | "h3" | "h4"
  size?: "sm" | "md"
  align?: "center" | "start"
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function EmptyState({
  variant = "empty",
  title,
  description,
  primaryAction,
  secondaryAction,
  illustration,
  heading: Heading = "h3",
  size = "md",
  align = "center",
  className,
  children,
  ...props
}: EmptyStateProps) {
  const centered = align === "center"
  return (
    <div
      data-slot="empty-state"
      data-variant={variant}
      className={cn(
        "flex flex-col text-foreground",
        centered ? "items-center text-center" : "items-start text-left",
        size === "sm" ? "px-5 py-8" : "px-6 py-12",
        className
      )}
      {...props}
    >
      {illustration === null ? null : (
        <div
          aria-hidden="true"
          data-slot="empty-state-illustration"
          className={cn("text-foreground", size === "sm" ? "w-40" : "w-52")}
        >
          {illustration ?? <EmptyStateIllustration variant={variant} />}
        </div>
      )}
      <Heading
        data-slot="empty-state-title"
        className={cn(
          "font-pack-heading tracking-tight text-balance",
          size === "sm" ? "mt-4 text-base" : "mt-5 text-lg"
        )}
      >
        {title}
      </Heading>
      {description ? (
        <p
          data-slot="empty-state-description"
          className={cn(
            "mt-1.5 max-w-[38ch] text-sm leading-relaxed text-muted-foreground text-pretty"
          )}
        >
          {description}
        </p>
      ) : null}
      {children}
      {primaryAction || secondaryAction ? (
        <div
          data-slot="empty-state-actions"
          className={cn(
            "flex flex-wrap gap-2",
            centered && "justify-center",
            size === "sm" ? "mt-5" : "mt-6"
          )}
        >
          {primaryAction ? (
            <Action
              action={primaryAction}
              className={cn(
                variant === "error"
                  ? "bg-foreground text-background hover:bg-foreground/85"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              )}
            />
          ) : null}
          {secondaryAction ? (
            <Action
              action={secondaryAction}
              className="border border-input text-foreground hover:border-foreground"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function Action({ action, className }: { action: EmptyStateAction; className?: string }) {
  const classes = cn(
    "inline-flex h-9 items-center justify-center rounded-button px-4 text-sm font-medium transition-colors duration-150 motion-reduce:transition-none",
    focus,
    className
  )
  return action.href ? (
    <a href={action.href} onClick={action.onClick} className={classes}>
      {action.label}
    </a>
  ) : (
    <button type="button" onClick={action.onClick} className={classes}>
      {action.label}
    </button>
  )
}

/**
 * The three drawings. Every fill and stroke is a theme colour, so they fit
 * any brand; the accent is used once in each.
 */
export function EmptyStateIllustration({
  variant = "empty",
  className,
}: {
  variant?: "empty" | "search" | "error"
  className?: string
}) {
  const common = {
    "aria-hidden": true,
    viewBox: "0 0 160 112",
    fill: "none",
    className: cn("block h-auto w-full", className),
  } as const

  if (variant === "search") {
    // A short list of results with a magnifier over the one that is not there.
    return (
      <svg {...common}>
        <g className="fill-card stroke-border" strokeWidth="1.5">
          <rect x="14" y="14" width="104" height="24" rx="6" />
          <rect x="14" y="74" width="104" height="24" rx="6" />
        </g>
        <rect x="14" y="44" width="104" height="24" rx="6" className="stroke-input" strokeWidth="1.5" strokeDasharray="4 4" />
        <g className="fill-border">
          <circle cx="28" cy="26" r="5" />
          <circle cx="28" cy="86" r="5" />
        </g>
        <g className="stroke-input" strokeWidth="3" strokeLinecap="round">
          <path d="M40 23h38M40 30h22" />
          <path d="M40 83h30M40 90h44" />
        </g>
        <circle cx="106" cy="58" r="25" className="fill-background stroke-foreground" strokeWidth="2.5" />
        <path d="m124.5 76.5 17 17" className="stroke-foreground" strokeWidth="6" strokeLinecap="round" />
        <path d="M93 58h9m6 0h11" className="stroke-input" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 6" />
        <circle cx="106" cy="58" r="6" className="fill-primary" />
        <path d="m103.6 55.6 4.8 4.8m0-4.8-4.8 4.8" className="stroke-primary-foreground" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    )
  }

  if (variant === "error") {
    // A window split by a crack, with a warning mark on its corner.
    return (
      <svg {...common}>
        <path d="M22 22a8 8 0 0 1 8-8h46l-7 18 11 12-9 16 10 14-6 16H30a8 8 0 0 1-8-8z" className="fill-card stroke-input" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M84 16h46a8 8 0 0 1 8 8v60a8 8 0 0 1-8 8H83l6-16-10-14 9-16-11-12z" className="fill-background stroke-input" strokeWidth="1.5" strokeLinejoin="round" transform="translate(2 4)" />
        <g className="fill-input">
          <circle cx="32" cy="24" r="2.25" />
          <circle cx="40" cy="24" r="2.25" />
          <circle cx="48" cy="24" r="2.25" />
        </g>
        <g className="stroke-border" strokeWidth="3" strokeLinecap="round">
          <path d="M32 42h30M32 52h22M32 62h28M32 72h18" />
          <path d="M100 46h30M104 56h20M100 66h26" />
        </g>
        <circle cx="128" cy="86" r="16" className="fill-foreground stroke-background" strokeWidth="3" />
        <path d="M128 77.5v10" className="stroke-background" strokeWidth="3" strokeLinecap="round" />
        <circle cx="128" cy="93.5" r="1.9" className="fill-background" />
        <path d="m72 6 3 5m9-7-1 6m10-2-4 4" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }

  // A calendar sheet with open slots, and the first one ready to be filled.
  return (
    <svg {...common}>
      <rect x="36" y="14" width="100" height="84" rx="8" className="fill-card stroke-border" strokeWidth="1.5" transform="rotate(5 86 56)" />
      <rect x="24" y="18" width="104" height="84" rx="8" className="fill-background stroke-input" strokeWidth="1.5" />
      <path d="M24 38h104" className="stroke-border" strokeWidth="1.5" />
      <path d="M46 12v12M106 12v12" className="stroke-foreground" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M60 28h32" className="stroke-input" strokeWidth="3" strokeLinecap="round" />
      <g className="stroke-input" strokeWidth="1.5" strokeDasharray="3 3">
        <rect x="58.5" y="46" width="20" height="13" rx="3.5" />
        <rect x="83" y="46" width="20" height="13" rx="3.5" />
        <rect x="107.5" y="46" width="13" height="13" rx="3.5" />
        <rect x="34" y="64" width="20" height="13" rx="3.5" />
        <rect x="58.5" y="64" width="20" height="13" rx="3.5" />
        <rect x="83" y="64" width="20" height="13" rx="3.5" />
        <rect x="34" y="82" width="20" height="13" rx="3.5" />
        <rect x="58.5" y="82" width="20" height="13" rx="3.5" />
      </g>
      <rect x="32" y="44" width="24" height="17" rx="5" className="fill-primary" />
      <path d="M44 48.5v8M40 52.5h8" className="stroke-primary-foreground" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}
