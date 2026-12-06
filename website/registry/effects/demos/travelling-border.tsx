import * as React from "react"

import { TravellingBorder, type TravellingBorderProps } from "../travelling-border"

const included = ["Online booking page", "Text reminders the day before", "Waiting list that fills cancellations", "Two locations"]
const lit = "shadow-[0_30px_90px_-30px_color-mix(in_oklab,var(--primary)_70%,transparent)]"

function Tick({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-ring text-background ${className}`}>
      <svg viewBox="0 0 16 16" className="size-[62%]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 8.5l3 2.8L12.5 5" />
      </svg>
    </span>
  )
}

export default function Demo({ thumb, ...props }: TravellingBorderProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] place-items-center px-10">
        <TravellingBorder {...props} thickness={(props.thickness ?? 1.5) * 2} className={`w-full max-w-[35rem] rounded-card bg-card p-11 text-card-foreground ${lit}`}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-3xl font-pack-heading">Practice</p>
            <span className="rounded-full border border-border bg-background px-4 py-2 text-lg font-medium text-muted-foreground">Most picked</span>
          </div>
          <p className="mt-8 flex items-baseline gap-4">
            <span className="text-[7.5rem] leading-none font-pack-display tracking-display">39</span>
            <span className="text-2xl text-muted-foreground">a clinician, each month</span>
          </p>
          <ul className="mt-9 grid gap-4 border-t border-border pt-8 text-2xl">
            {included.slice(0, 2).map((line) => (
              <li key={line} className="flex items-center gap-4">
                <Tick className="size-8" />
                {line}
              </li>
            ))}
          </ul>
        </TravellingBorder>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-sm">
        <TravellingBorder {...props} className={`rounded-card bg-card p-7 text-card-foreground ${lit}`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-pack-heading">Practice</h2>
            <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground">Most clinics pick this</span>
          </div>
          <p className="mt-5 flex items-baseline gap-2">
            <span className="text-display font-pack-display tracking-display">39</span>
            <span className="text-sm text-muted-foreground">a clinician, each month</span>
          </p>
          <ul className="mt-6 grid gap-3 border-t border-border pt-6 text-sm">
            {included.map((line) => (
              <li key={line} className="flex items-start gap-3">
                <Tick className="mt-0.5 size-4" />
                {line}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Start a 30-day trial
          </button>
        </TravellingBorder>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">Not sure which plan fits?</p>
          <TravellingBorder
            {...props}
            as="button"
            type="button"
            className="inline-flex h-11 items-center rounded-button bg-background px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Compare plans
          </TravellingBorder>
        </div>
      </div>
    </div>
  )
}
