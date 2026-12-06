// designlang Website pack: feature with screenshot, left and right.
// Written for the pack; no third-party code. Two drawn screens are built in
// (the waiting list and the room lanes); pass your own through `shot`.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FeatureSplitProps = {
  /** Which side the screenshot sits on from the `lg` breakpoint up. */
  side?: "left" | "right"
  title?: string
  description?: string
  points?: string[]
  /** One figure that backs the claim, set under the points. */
  figure?: { value: string; label: string }
  link?: { label: string; href: string }
  /** Which drawn screen to show, when `shot` is not given. */
  visual?: "waitlist" | "lanes"
  /** Your own screenshot or image. */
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
  figure = { value: "7 in 10", label: "cancelled slots are taken again the same day" },
  link = { label: "How the waiting list works", href: "#waiting-list" },
  visual = "waitlist",
  shot,
  className,
}: FeatureSplitProps) {
  return (
    <section
      className={cn("overflow-hidden bg-background text-foreground", className)}
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-x-16 gap-y-12 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:py-20">
        <div className={cn(side === "left" && "lg:order-2")}>
          <h2 className="max-w-[18ch] text-title font-pack-display tracking-display text-balance">
            {title}
          </h2>
          <p className="mt-4 max-w-[46ch] text-body text-muted-foreground text-pretty">
            {description}
          </p>
          <ul className="mt-6 grid gap-3 text-sm">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-px grid size-5 shrink-0 place-items-center rounded-full border border-input"
                >
                  <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
                  </svg>
                </span>
                {point}
              </li>
            ))}
          </ul>
          {figure ? (
            <p className="mt-7 flex max-w-sm items-center gap-4 border-l-2 border-foreground pl-4">
              <span className="whitespace-nowrap text-2xl font-pack-display tracking-display">
                {figure.value}
              </span>
              <span className="text-sm text-muted-foreground">
                {figure.label}
              </span>
            </p>
          ) : null}
          {link ? (
            <a
              href={link.href}
              className="group mt-7 inline-flex items-center gap-1.5 rounded-button text-sm font-medium underline decoration-input underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              {link.label}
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
          ) : null}
        </div>

        <div className={cn("relative", side === "left" && "lg:order-1")}>
          {/* A tilted sheet behind the screen. */}
          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-0 rounded-card border border-border bg-card",
              side === "left" ? "-rotate-2" : "rotate-2"
            )}
          />
          <div className="relative">
            {shot ?? (visual === "lanes" ? <LanesShot /> : <WaitlistShot />)}
          </div>
        </div>
      </div>
    </section>
  )
}

function Window({
  label,
  title,
  meta,
  children,
}: {
  label: string
  title: string
  meta: string
  children: React.ReactNode
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className="overflow-hidden rounded-card border border-border bg-background text-foreground shadow-xl"
    >
      <div className="flex items-center gap-3 border-b border-border bg-card px-4 py-3 text-sm text-card-foreground">
        <span className="flex gap-1.5">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-2.5 rounded-full border border-input" />
          ))}
        </span>
        <span className="font-pack-heading">{title}</span>
        <span className="ml-auto text-xs text-muted-foreground">{meta}</span>
      </div>
      {children}
    </div>
  )
}

const queue: [string, string, string, boolean][] = [
  ["DM", "Dara Mbeki", "Offered 09:30 tomorrow", true],
  ["LP", "Luis Pereira", "Next in line", false],
  ["NS", "Neha Sato", "Joined Monday", false],
  ["OB", "Owen Brandt", "Joined Monday", false],
]

function WaitlistShot() {
  return (
    <Window
      label="A waiting list in Harbor. The first person has been offered tomorrow's cancelled slot and has 14 minutes left to answer."
      title="Waiting list"
      meta="4 people"
    >
      <div className="flex items-center gap-3 border-b border-border px-4 py-3 text-sm">
        <span className="grid size-8 shrink-0 place-items-center rounded-button bg-primary text-primary-foreground">
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 4.5V8l2.5 1.5M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0Z" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Tomorrow 09:30 is free again</span>
          <span className="block text-xs text-muted-foreground">
            Cancelled 4 minutes ago
          </span>
        </span>
      </div>
      <ul className="text-sm">
        {queue.map(([initials, name, state, offered], row) => (
          <li
            key={name}
            className={cn(
              "flex items-center gap-3 px-4 py-3",
              row > 0 && "border-t border-border"
            )}
          >
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full text-xs font-medium",
                offered
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-card-foreground"
              )}
            >
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {state}
              </span>
            </span>
            {offered ? (
              <span className="shrink-0 rounded-button border border-input px-2 py-1 text-xs tabular-nums">
                14:00 left
              </span>
            ) : (
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {row + 1}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Window>
  )
}

const lanes: [string, [number, number, string, boolean][]][] = [
  ["Room 1", [[0, 3, "Okafor", false], [4, 2, "Castillo", false], [7, 3, "Whitlock", false]]],
  ["Room 2", [[1, 2, "Banerjee", false], [3, 4, "Fontaine", true]]],
  ["Room 3", [[0, 2, "Sato", false], [5, 4, "Lindqvist", false]]],
  ["Dr Okafor", [[0, 3, "Room 1", false], [3, 4, "Room 2", true], [8, 2, "Room 1", false]]],
]

function LanesShot() {
  return (
    <Window
      label="A day in Harbor with a lane for each room and clinician. One booking is shown in both the room lane and the clinician's lane."
      title="Wednesday 14 May"
      meta="3 rooms"
    >
      <div className="grid gap-2.5 p-4 text-xs">
        <div className="grid grid-cols-[4.5rem_1fr] gap-2 text-muted-foreground">
          <span />
          <span className="flex justify-between tabular-nums">
            <span>08:00</span>
            <span>10:30</span>
            <span>13:00</span>
          </span>
        </div>
        {lanes.map(([lane, blocks]) => (
          <div key={lane} className="grid grid-cols-[4.5rem_1fr] items-center gap-2">
            <span className="truncate font-medium">{lane}</span>
            <span className="grid h-10 grid-cols-10 gap-1 rounded-button bg-card p-1">
              {blocks.map(([start, length, who, on]) => (
                <span
                  key={start}
                  style={{ gridColumn: `${start + 1} / span ${length}` }}
                  className={cn(
                    "flex items-center overflow-hidden rounded-[4px] px-1.5",
                    on
                      ? "bg-primary font-medium text-primary-foreground"
                      : "border border-border bg-background text-muted-foreground"
                  )}
                >
                  <span className="truncate">{who}</span>
                </span>
              ))}
            </span>
          </div>
        ))}
        <p className="mt-1 flex items-center gap-2 rounded-button border border-border px-3 py-2 text-muted-foreground">
          <span className="size-2 shrink-0 rounded-full bg-primary" />
          A clash is refused before it is made, whoever takes the booking.
        </p>
      </div>
    </Window>
  )
}
