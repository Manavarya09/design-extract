// designlang Website pack: feature with screenshot, left and right.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FeatureSplitProps = {
  /** Which side the screenshot sits on from the `lg` breakpoint up. */
  side?: "left" | "right"
  title?: string
  description?: string
  points?: string[]
  link?: { label: string; href: string }
  /** Your own screenshot or image. The drawn waiting list is a stand-in. */
  shot?: React.ReactNode
  className?: string
}

const defaultPoints = [
  "Patients join the list from your booking page",
  "Offers go out in the order people joined",
  "An unanswered offer passes on after 20 minutes",
]

export function FeatureSplit({
  side = "right",
  title = "A cancelled slot fills itself",
  description = "When someone cancels, Harbor offers the time to the next person on your waiting list and books whoever says yes first.",
  points = defaultPoints,
  link = { label: "How the waiting list works", href: "#waiting-list" },
  shot,
  className,
}: FeatureSplitProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto grid w-full max-w-6xl items-center gap-x-16 gap-y-10 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:py-20">
        <div className={cn(side === "left" && "lg:order-2")}>
          <h2 className="max-w-[18ch] text-title font-pack-display tracking-display text-balance">
            {title}
          </h2>
          <p className="mt-4 max-w-[46ch] text-body text-muted-foreground">
            {description}
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            {points.map((point) => (
              <li key={point} className="flex gap-3">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="mt-0.5 size-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.5 8.5 6 12l7.5-8" />
                </svg>
                {point}
              </li>
            ))}
          </ul>
          {link ? (
            <a
              href={link.href}
              className="mt-7 inline-block rounded-button text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {link.label}
            </a>
          ) : null}
        </div>

        <div className={cn(side === "left" && "lg:order-1")}>
          {shot ?? <WaitingListShot />}
        </div>
      </div>
    </section>
  )
}

const queue: [string, string, string, boolean][] = [
  ["DM", "Dana Mbeki", "Offered 09:30 tomorrow", true],
  ["LP", "Luis Paredes", "Next in line", false],
  ["HS", "Hana Sato", "Joined Monday", false],
  ["OB", "Owen Brandt", "Joined Monday", false],
]

function WaitingListShot() {
  return (
    <div
      role="img"
      aria-label="A waiting list in Harbor, with the first person offered tomorrow's cancelled slot"
      className="rounded-card border border-border bg-card p-2 text-card-foreground"
    >
      <div className="flex items-center justify-between px-3 py-2.5 text-sm">
        <span className="font-pack-heading">Waiting list</span>
        <span className="text-muted-foreground">4 people</span>
      </div>
      <ul className="space-y-1.5">
        {queue.map(([initials, name, status, offered]) => (
          <li
            key={name}
            className={cn(
              "flex items-center gap-3 rounded-button border px-3 py-3 text-sm",
              offered
                ? "border-primary bg-background text-foreground"
                : "border-transparent"
            )}
          >
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full text-xs font-medium",
                offered
                  ? "bg-primary text-primary-foreground"
                  : "border border-border"
              )}
            >
              {initials}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {status}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
