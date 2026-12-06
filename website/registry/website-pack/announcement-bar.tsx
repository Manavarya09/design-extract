"use client"

// designlang Website pack: announcement bar.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type AnnouncementBarProps = {
  label?: string
  message?: string
  link?: { label: string; href: string }
  /** inverted: page text colour as the fill. accent: the brand colour. plain: a ruled strip on the page. */
  tone?: "inverted" | "accent" | "plain"
  dismissible?: boolean
  onDismiss?: () => void
  className?: string
}

const tones = {
  inverted: {
    bar: "bg-foreground text-background",
    label: "bg-primary text-primary-foreground",
    ring: "focus-visible:outline-background",
    rule: "bg-background",
  },
  accent: {
    bar: "bg-primary text-primary-foreground",
    label: "border border-primary-foreground",
    ring: "focus-visible:outline-primary-foreground",
    rule: "bg-primary-foreground",
  },
  plain: {
    bar: "border-b border-border bg-card text-card-foreground",
    label: "bg-primary text-primary-foreground",
    ring: "focus-visible:outline-ring",
    rule: "bg-foreground",
  },
}

export function AnnouncementBar({
  label = "New",
  message = "Shared calendars are here. One view for every room and every clinician.",
  link = { label: "See how it works", href: "#shared-calendars" },
  tone = "inverted",
  dismissible = true,
  onDismiss,
  className,
}: AnnouncementBarProps) {
  const [shown, setShown] = React.useState(true)
  if (!shown) return null
  const look = tones[tone]
  const focus = cn(
    "focus-visible:outline-2 focus-visible:outline-offset-2",
    look.ring
  )

  return (
    <aside aria-label="Announcement" className={cn(look.bar, className)}>
      <div className="mx-auto flex w-full max-w-6xl items-start gap-3 px-5 py-2.5 text-sm sm:items-center sm:px-8">
        {label ? (
          <span
            className={cn(
              "mt-0.5 inline-flex h-5 shrink-0 items-center gap-1.5 rounded-button px-2 text-xs font-medium sm:mt-0",
              look.label
            )}
          >
            <span aria-hidden="true" className="relative grid size-1.5">
              <span className="absolute inset-0 rounded-full bg-current opacity-60 motion-safe:animate-ping" />
              <span className="size-1.5 rounded-full bg-current" />
            </span>
            {label}
          </span>
        ) : null}
        <p className="min-w-0 flex-1 text-pretty">
          {message}
          {link ? (
            <>
              {" "}
              <a
                href={link.href}
                className={cn(
                  "group inline-flex items-center gap-1 whitespace-nowrap rounded-button font-medium",
                  focus
                )}
              >
                <span className="relative">
                  {link.label}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-0 -bottom-px h-px origin-left transition-transform duration-300 group-hover:scale-x-0 motion-reduce:transition-none",
                      look.rule
                    )}
                  />
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" />
                </svg>
              </a>
            </>
          ) : null}
        </p>
        {dismissible ? (
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => {
              setShown(false)
              onDismiss?.()
            }}
            className={cn(
              "-mr-2 grid size-7 shrink-0 place-items-center rounded-button transition-transform hover:rotate-90 motion-reduce:transition-none",
              focus
            )}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            </svg>
          </button>
        ) : null}
      </div>
    </aside>
  )
}
