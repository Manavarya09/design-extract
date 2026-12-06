import * as React from "react"

import { LeaningCard, type LeaningCardProps } from "../leaning-card"

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

// The appointment card, at page size or large for the library card.
function Visit({ big, ...props }: LeaningCardProps & { big?: boolean }) {
  return (
    <LeaningCard
      {...props}
      className={`w-full min-w-0 rounded-card border border-border bg-card text-card-foreground ${big ? "max-w-[36rem] p-10" : "max-w-sm p-6"}`}
    >
      <div className="flex items-start justify-between gap-4 [transform-style:preserve-3d]">
        <div className="flex min-w-0 items-center gap-3 [transform-style:preserve-3d]">
          <svg data-depth="0.7" aria-hidden="true" viewBox="0 0 48 48" className={`shrink-0 rounded-full shadow-[0_0_0_2px_var(--ring)] ${big ? "size-20" : "size-12"}`}>
            <circle cx="24" cy="24" r="24" style={{ fill: "var(--primary)" }} />
            <circle cx="24" cy="19" r="7.5" style={{ fill: "var(--primary-foreground)" }} />
            <path d="M9.5 41.5a14.5 14.5 0 0 1 29 0A23.9 23.9 0 0 1 24 48a23.9 23.9 0 0 1-14.5-6.5z" style={{ fill: "var(--primary-foreground)" }} />
          </svg>
          <div data-depth="0.45" className="min-w-0">
            <p className={`truncate font-pack-heading ${big ? "text-3xl" : "text-base"}`}>Dr Lena Fischer</p>
            <p className={`truncate text-muted-foreground ${big ? "mt-1 text-xl" : "text-sm"}`}>Physiotherapy, room 3</p>
          </div>
        </div>
        <span data-depth="0.85" className={`inline-flex shrink-0 items-center rounded-full border border-border bg-background font-medium text-foreground ${big ? "gap-2.5 px-4 py-2 text-lg" : "gap-1.5 px-2.5 py-1 text-xs"}`}>
          <span aria-hidden="true" className={`rounded-full bg-ring shadow-[0_0_10px_var(--ring)] ${big ? "size-3" : "size-1.5"}`} />
          Confirmed
        </span>
      </div>
      <dl data-depth="0.3" className={`grid grid-cols-2 gap-3 border-t border-border ${big ? "mt-9 pt-8 text-xl" : "mt-6 pt-5 text-sm"}`}>
        <div>
          <dt className="text-muted-foreground">Date</dt>
          <dd className="mt-1 font-medium">Thursday 14 March</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Time</dt>
          <dd className="mt-1 font-medium">10:30, 40 minutes</dd>
        </div>
      </dl>
      <div data-depth="1" className={`flex flex-wrap ${big ? "mt-9 gap-4" : "mt-6 gap-3"}`}>
        <button
          type="button"
          tabIndex={big ? -1 : undefined}
          className={`inline-flex flex-1 items-center justify-center rounded-button bg-primary font-medium whitespace-nowrap text-primary-foreground shadow-[0_10px_30px_-10px_color-mix(in_oklab,var(--primary)_90%,transparent)] ${big ? "h-16 px-7 text-xl" : "h-11 px-5 text-sm"} ${ring}`}
        >
          Add to calendar
        </button>
        <button
          type="button"
          tabIndex={big ? -1 : undefined}
          className={`inline-flex items-center justify-center rounded-button border border-input bg-background font-medium text-foreground ${big ? "h-16 px-7 text-xl" : "h-11 px-5 text-sm"} ${ring}`}
        >
          Reschedule
        </button>
      </div>
    </LeaningCard>
  )
}

export default function Demo({ thumb, ...props }: LeaningCardProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] place-items-center px-10">
        <div className="w-full">
          <Visit {...props} big depth={(props.depth ?? 24) * 1.8} />
        </div>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-md">
        <div className="text-center">
          <h2 className="text-title font-pack-heading text-balance">Your next visit</h2>
          <p className="mx-auto mt-3 max-w-[40ch] text-body text-muted-foreground">Move the pointer over the card.</p>
        </div>
        <div className="mt-10">
          <Visit {...props} />
        </div>
      </div>
    </div>
  )
}
