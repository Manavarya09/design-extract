"use client"

// designlang Website pack: announcement bar.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type AnnouncementBarProps = {
  label?: string
  message?: string
  link?: { label: string; href: string }
  dismissible?: boolean
  onDismiss?: () => void
  className?: string
}

export function AnnouncementBar({
  label = "New",
  message = "Shared calendars are here. One view for every room and every clinician.",
  link = { label: "See how it works", href: "#shared-calendars" },
  dismissible = true,
  onDismiss,
  className,
}: AnnouncementBarProps) {
  const [shown, setShown] = React.useState(true)
  if (!shown) return null

  return (
    <aside
      aria-label="Announcement"
      className={cn("bg-foreground text-background", className)}
    >
      <div className="mx-auto flex w-full max-w-6xl items-start gap-3 px-5 py-2.5 text-sm sm:items-center sm:px-8">
        {label ? (
          <span className="mt-0.5 shrink-0 rounded-button bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground sm:mt-0">
            {label}
          </span>
        ) : null}
        <p className="min-w-0 flex-1 leading-snug">
          {message}{" "}
          {link ? (
            <a
              href={link.href}
              className="whitespace-nowrap font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
            >
              {link.label}
            </a>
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
            className="-mr-2 grid size-8 shrink-0 place-items-center rounded-button focus-visible:outline-2 focus-visible:outline-background"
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
