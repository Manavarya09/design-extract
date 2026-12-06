"use client"

import * as React from "react"

import { Pagination, PaginationSummary } from "../pagination"

const patients = ["Amara Nwosu", "Tomas Reyes", "Hana Sato", "Lucia Marin", "Idris Bello", "Freya Holm", "Marcus Webb", "Noor Rahimi", "Elena Costa", "Ravi Menon", "Sofia Lindahl"]
const kinds = ["Check-up and clean", "Filling", "Hygienist", "Check-up", "Whitening review", "Emergency visit", "Crown fitting"]
const clinicians = ["Dr Okafor", "Dr Lindqvist", "Priya Raman", "Dr Okafor", "Dr Adeyemi"]
const states = ["Confirmed", "Confirmed", "No reply yet", "Confirmed", "Moved"]
const TOTAL = 118

// Row n of the list, worked out from n so every page has its own rows.
const visit = (n: number) => ({
  id: n,
  patient: patients[(n * 7) % patients.length],
  kind: kinds[(n * 3) % kinds.length],
  clinician: clinicians[n % clinicians.length],
  day: 14 + Math.floor(n / 9),
  time: `${String(8 + (n % 9)).padStart(2, "0")}:${["00", "20", "40"][n % 3]}`,
  state: states[(n * 2) % states.length],
})

const waiting = [
  ["Tomas Reyes", "Any morning", "Since 6 May"],
  ["Noor Rahimi", "Dr Okafor only", "Since 8 May"],
  ["Freya Holm", "After 16:00", "Since 11 May"],
  ["Ravi Menon", "Any time", "Since 12 May"],
  ["Hana Sato", "Fridays", "Since 12 May"],
  ["Marcus Webb", "Any morning", "Since 13 May"],
  ["Elena Costa", "Room 1", "Since 13 May"],
  ["Idris Bello", "Any time", "Since 14 May"],
]

export default function PaginationDemo() {
  const [page, setPage] = React.useState(3)
  const [pageSize, setPageSize] = React.useState(5)
  const [small, setSmall] = React.useState(7)
  const [queue, setQueue] = React.useState(2)

  const pageCount = Math.ceil(TOTAL / pageSize)
  const current = Math.min(page, pageCount)
  const rows = Array.from(
    { length: Math.min(pageSize, TOTAL - (current - 1) * pageSize) },
    (_, i) => visit((current - 1) * pageSize + i)
  )
  const queueRows = waiting.slice((queue - 1) * 3, queue * 3)

  return (
    <div className="grid gap-5">
      <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-4 sm:px-6">
          <h2 className="text-lg font-pack-heading tracking-tight">
            Visits from 14 May 2026
          </h2>
          <p className="text-sm text-muted-foreground">Northgate Dental, all rooms</p>
        </header>
        <table className="w-full border-t border-border bg-background text-left text-sm">
          <thead className="text-muted-foreground">
            <tr className="border-b border-border">
              <th scope="col" className="px-5 py-2.5 font-medium sm:px-6">Patient</th>
              <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">Visit</th>
              <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">Clinician</th>
              <th scope="col" className="px-3 py-2.5 font-medium">When</th>
              <th scope="col" className="px-5 py-2.5 text-right font-medium sm:px-6">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3 font-medium sm:px-6">{r.patient}</td>
                <td className="hidden px-3 py-3 text-muted-foreground md:table-cell">{r.kind}</td>
                <td className="hidden px-3 py-3 text-muted-foreground sm:table-cell">{r.clinician}</td>
                <td className="px-3 py-3 whitespace-nowrap tabular-nums text-muted-foreground">
                  {r.day} May, {r.time}
                </td>
                <td className="px-5 py-3 text-right whitespace-nowrap sm:px-6">
                  {r.state === "Confirmed" ? (
                    <span className="inline-flex h-6 items-center rounded-full bg-foreground px-2.5 text-xs font-medium text-background">
                      {r.state}
                    </span>
                  ) : (
                    <span className="inline-flex h-6 items-center rounded-full border border-input px-2.5 text-xs font-medium">
                      {r.state}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-3 sm:px-6">
          <PaginationSummary
            page={current}
            pageSize={pageSize}
            total={TOTAL}
            noun="visits"
            pageSizeOptions={[5, 8, 12]}
            onPageSizeChange={(next) => {
              setPageSize(next)
              setPage(1)
            }}
          />
          <Pagination page={current} pageCount={pageCount} onPageChange={setPage} />
        </footer>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="rounded-card border border-border p-5 sm:p-6">
          <h3 className="text-base font-pack-heading tracking-tight">Small</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            For a dense table or a side panel. Two neighbours are shown either
            side of the page, with a gap at both ends.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border pt-4">
            <PaginationSummary page={small} pageSize={20} total={472} noun="patients" size="sm" />
            <Pagination
              aria-label="Patients, pages"
              size="sm"
              siblings={2}
              page={small}
              pageCount={24}
              onPageChange={setSmall}
            />
          </div>
        </section>

        <section className="rounded-card border border-border bg-card text-card-foreground">
          <h3 className="px-5 pt-5 text-base font-pack-heading tracking-tight">
            Waiting list
          </h3>
          <ul className="mt-3 divide-y divide-border border-y border-border bg-background text-sm">
            {queueRows.map(([name, wants, since]) => (
              <li key={name} className="flex items-center justify-between gap-3 px-5 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{name}</span>
                  <span className="block truncate text-muted-foreground">{wants}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{since}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-end px-5 py-3">
            <Pagination
              aria-label="Waiting list, pages"
              size="sm"
              compact
              page={queue}
              pageCount={3}
              onPageChange={setQueue}
            />
          </div>
        </section>
      </div>
    </div>
  )
}
