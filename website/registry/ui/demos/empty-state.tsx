import * as React from "react"

import { EmptyState } from "../empty-state"

function Frame({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col overflow-hidden rounded-card border border-border bg-card text-card-foreground">
      <header className="flex h-14 items-center justify-between gap-3 border-b border-border px-4">
        {header}
      </header>
      <div className="grid flex-1 place-items-center">{children}</div>
    </section>
  )
}

export default function EmptyStateDemo() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Frame
        header={
          <>
            <h3 className="text-sm font-pack-heading">Waiting list</h3>
            <span className="text-xs tabular-nums text-muted-foreground">0 people</span>
          </>
        }
      >
        <EmptyState
          size="sm"
          heading="h4"
          title="Nobody is waiting yet"
          description="Patients who ask for an earlier slot join this list. The next cancellation is offered to them in order."
          primaryAction={{ label: "Add a patient", href: "#add" }}
          secondaryAction={{ label: "How it works", href: "#how" }}
        />
      </Frame>

      <Frame
        header={
          <label className="relative block w-full">
            <span className="sr-only">Search patients</span>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <circle cx="7" cy="7" r="4.25" />
              <path d="m10.25 10.25 3 3" />
            </svg>
            <input
              type="search"
              defaultValue="Okafr"
              className="h-9 w-full rounded-button border border-input bg-background pl-9 pr-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </label>
        }
      >
        <EmptyState
          variant="search"
          size="sm"
          heading="h4"
          title="No patients match “Okafr”"
          description="Check the spelling, or search by phone number or date of birth instead."
          primaryAction={{ label: "Clear search" }}
          secondaryAction={{ label: "New patient", href: "#new" }}
        />
      </Frame>

      <Frame
        header={
          <>
            <h3 className="text-sm font-pack-heading">Thursday 14 May</h3>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M6 1.75 11 10.25H1z" strokeLinejoin="round" />
                <path d="M6 5v2.25M6 8.75v.1" />
              </svg>
              Not loaded
            </span>
          </>
        }
      >
        <EmptyState
          variant="error"
          size="sm"
          heading="h4"
          title="The schedule did not load"
          description="Harbor could not reach the calendar. Your bookings are safe. Try again in a moment."
          primaryAction={{ label: "Try again" }}
          secondaryAction={{ label: "Check status", href: "#status" }}
        />
      </Frame>
    </div>
  )
}
