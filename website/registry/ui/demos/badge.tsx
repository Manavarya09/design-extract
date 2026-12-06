"use client"

import * as React from "react"

import { Badge, CountBadge, type BadgeProps } from "../badge"

const icon = (d: string) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)
const Check = icon("m2.5 6.5 2.5 2.5 4.5-5.5")
const Sent = icon("M10.5 1.5 5 7m5.5-5.5L7 10.5 5 7 1.5 5z")
const Cross = icon("m3 3 6 6m0-6-6 6")
const Alert = icon("M6 3.25v3.5M6 8.9v.1")

// Each status has its own look and its own mark, so none depends on colour.
const statuses: Record<string, Pick<BadgeProps, "variant" | "icon" | "dot">> = {
  Confirmed: { variant: "solid", icon: Check },
  "Reminder sent": { variant: "subtle", icon: Sent },
  "Waiting list": { variant: "outline", dot: "ring" },
  Cancelled: { variant: "subtle", icon: Cross },
  "No-show": { variant: "inverted", icon: Alert },
}

const visits = [
  ["09:30", "Amara Nwosu", "Check-up", "Dr Okafor", "Confirmed"],
  ["10:15", "Luis Pereira", "Filling", "Dr Okafor", "Reminder sent"],
  ["11:00", "Neha Sato", "Hygienist", "Dr Lindqvist", "Waiting list"],
  ["11:45", "Owen Brandt", "Crown fitting", "Dr Haddad", "Cancelled"],
  ["13:30", "Dara Mbeki", "Check-up", "Dr Lindqvist", "No-show"],
  ["14:15", "Priya Raman", "Whitening", "Dr Haddad", "Confirmed"],
]

const startFilters = ["Dr Okafor", "Room 2", "This week", "Reminder sent"]

export default function BadgeDemo() {
  const [filters, setFilters] = React.useState(startFilters)
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <h3 className="text-base font-pack-heading tracking-tight">Today at Northgate Dental</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">Thursday 14 May</p>
          </div>
          <Badge variant="outline" dot="live">
            Open now
          </Badge>
        </header>
        <table className="w-full border-t border-border text-left text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th scope="col" className="py-2.5 pl-5 pr-3 font-medium">Time</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Patient</th>
              <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">Clinician</th>
              <th scope="col" className="py-2.5 pl-3 pr-5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {visits.map(([time, patient, reason, clinician, status]) => (
              <tr key={time} className="border-t border-border">
                <td className="py-3 pl-5 pr-3 align-middle tabular-nums text-muted-foreground">{time}</td>
                <td className="px-3 py-3 align-middle">
                  <span className="block font-medium">{patient}</span>
                  <span className="block text-xs text-muted-foreground">{reason}</span>
                </td>
                <td className="hidden px-3 py-3 align-middle sm:table-cell">{clinician}</td>
                <td className="py-3 pl-3 pr-5 align-middle">
                  <Badge {...statuses[status]}>{status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-5">
        <section className="rounded-card border border-border p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-sm font-pack-heading">
              Filters
              <CountBadge count={filters.length} label="filters applied" variant="inverted" />
            </h3>
            <button
              type="button"
              onClick={() => setFilters(filters.length ? [] : startFilters)}
              className="rounded-sm text-sm font-medium underline decoration-input underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {filters.length ? "Clear all" : "Put them back"}
            </button>
          </div>
          <ul className="mt-4 flex min-h-7 flex-wrap gap-2">
            {filters.map((filter) => (
              <li key={filter} className="flex">
                <Badge
                  size="lg"
                  shape="tag"
                  variant="subtle"
                  onRemove={() => setFilters((list) => list.filter((f) => f !== filter))}
                  removeLabel={`Remove the filter ${filter}`}
                >
                  {filter}
                </Badge>
              </li>
            ))}
            {filters.length === 0 ? (
              <li className="text-sm text-muted-foreground">No filters. Every visit is shown.</li>
            ) : null}
          </ul>
        </section>

        <section className="rounded-card border border-border p-5">
          <h3 className="text-sm font-pack-heading">Looks and sizes</h3>
          <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-3 text-sm">
            <dt className="text-muted-foreground">Solid</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <Badge variant="solid" size="sm">New</Badge>
              <Badge variant="solid">Confirmed</Badge>
              <Badge variant="solid" size="lg" icon={Check}>Paid in full</Badge>
            </dd>
            <dt className="text-muted-foreground">Inverted</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <Badge variant="inverted" size="sm">Late</Badge>
              <Badge variant="inverted" icon={Alert}>No-show</Badge>
              <Badge variant="inverted" size="lg" dot>Needs a call</Badge>
            </dd>
            <dt className="text-muted-foreground">Outline</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" size="sm">Draft</Badge>
              <Badge variant="outline" dot="ring">Waiting list</Badge>
              <Badge variant="outline" size="lg" shape="tag">Room 2</Badge>
            </dd>
            <dt className="text-muted-foreground">Subtle</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <Badge size="sm">Phone</Badge>
              <Badge icon={Sent}>Reminder sent</Badge>
              <Badge size="lg" shape="tag" dot>First visit</Badge>
            </dd>
            <dt className="text-muted-foreground">Counts</dt>
            <dd className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="inline-flex items-center gap-1.5 font-medium">
                Inbox <CountBadge count={4} label="unread" />
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                Waiting <CountBadge count={128} label="on the waiting list" variant="inverted" />
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                Forms <CountBadge count={12} label="to review" variant="outline" />
              </span>
            </dd>
          </dl>
        </section>
      </div>
    </div>
  )
}
