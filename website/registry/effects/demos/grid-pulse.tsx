import * as React from "react"

import { GridPulse, type GridPulseProps } from "../grid-pulse"

export default function Demo({ thumb, ...props }: GridPulseProps & { thumb?: boolean }) {
  if (thumb) return <GridPulse {...props} />
  return (
    <GridPulse {...props} className="grid place-items-center px-6 py-16">
      <form
        action="#"
        className="w-full max-w-md rounded-card border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8"
      >
        <h2 className="text-title font-pack-heading text-balance">Get the monthly diary report</h2>
        <p className="mt-2 text-body text-muted-foreground">
          One email a month: how full your diary was, and where the gaps were. Move the pointer over the grid.
        </p>
        <label htmlFor="grid-pulse-email" className="mt-6 block text-sm font-medium">
          Work email
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="grid-pulse-email"
            type="email"
            autoComplete="email"
            placeholder="you@clinic.example"
            className="h-11 min-w-0 flex-1 rounded-button border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Sign up
          </button>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">No patient data is used. Stop it at any time.</p>
      </form>
    </GridPulse>
  )
}
