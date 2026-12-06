import * as React from "react"

import { GradientDrift, type GradientDriftProps } from "../gradient-drift"

export default function Demo({ thumb, ...props }: GradientDriftProps & { thumb?: boolean }) {
  if (thumb) return <GradientDrift {...props} />
  return (
    <GradientDrift {...props} className="grid place-items-center px-6 py-20 text-center">
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-muted-foreground">Harbor for clinics</p>
        <h2 className="mt-3 text-display font-pack-display tracking-display text-balance">
          Booking that runs itself
        </h2>
        <p className="mx-auto mt-4 max-w-[44ch] text-body text-muted-foreground">
          Patients book online, get a reminder the day before, and the waiting list fills any gap.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#start"
            className="inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Start a trial
          </a>
          <a
            href="#tour"
            className="inline-flex h-11 items-center rounded-button border border-input bg-background px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Take the tour
          </a>
        </div>
      </div>
    </GradientDrift>
  )
}
