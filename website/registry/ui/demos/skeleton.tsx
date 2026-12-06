"use client"

import * as React from "react"

import { Skeleton, SkeletonCard, SkeletonRegion, SkeletonTable, SkeletonText } from "../skeleton"

const schedule = [
  ["AN", "Amara Nwosu", "Check-up, Room 2", "09:30"],
  ["LP", "Luis Pereira", "Filling, Room 2", "10:15"],
  ["NS", "Neha Sato", "Hygienist, Room 1", "11:00"],
  ["OB", "Owen Brandt", "Crown fitting, Room 3", "11:45"],
]

const visits = [
  ["Dara Mbeki", "Check-up", "Dr Lindqvist", "Room 1", "Confirmed"],
  ["Priya Raman", "Whitening", "Dr Haddad", "Room 3", "Reminder sent"],
  ["Tomas Keller", "First visit", "Dr Okafor", "Room 2", "Waiting list"],
  ["Ines Duarte", "Hygienist", "Dr Lindqvist", "Room 1", "Confirmed"],
]

const grid =
  "grid grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,1fr))] items-center gap-4 border-b border-border px-5 sm:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]"

function ScheduleCard() {
  return (
    <div className="rounded-card border border-border bg-card text-card-foreground">
      <div className="flex items-center justify-between gap-4 px-5 pb-1 pt-5">
        <div>
          <h4 className="text-base font-pack-heading leading-tight tracking-tight">Dr Okafor</h4>
          <p className="mt-1 text-xs text-muted-foreground">Thursday 14 May, 4 visits</p>
        </div>
        <span className="inline-flex h-8 items-center rounded-button border border-input px-3 text-[0.8125rem] font-medium">
          Add visit
        </span>
      </div>
      <ul className="divide-y divide-border px-5">
        {schedule.map(([initials, name, detail, time]) => (
          <li key={name} className="flex items-center gap-3 py-3">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-background text-xs font-medium text-foreground">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium leading-tight">{name}</span>
              <span className="mt-1 block truncate text-xs leading-tight text-muted-foreground">{detail}</span>
            </span>
            <span className="inline-flex h-6 w-16 items-center justify-center rounded-full border border-border bg-background text-xs font-medium tabular-nums text-foreground">
              {time}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex gap-2 border-t border-border px-5 py-4">
        <span className="inline-flex h-9 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground">
          Open calendar
        </span>
        <span className="inline-flex h-9 items-center rounded-button border border-input px-4 text-sm font-medium">
          Print
        </span>
      </div>
    </div>
  )
}

function VisitsTable() {
  return (
    <div className="text-sm">
      <div className={`${grid} py-3 text-xs font-medium text-muted-foreground`}>
        <span>Patient</span>
        <span className="max-sm:hidden">Clinician</span>
        <span>Room</span>
        <span>Status</span>
      </div>
      {visits.map(([name, reason, clinician, room, status]) => (
        <div key={name} className={`${grid} py-3.5 last:border-b-0`}>
          <span className="min-w-0">
            <span className="block truncate font-medium leading-tight">{name}</span>
            <span className="mt-1 block truncate text-xs leading-tight text-muted-foreground">{reason}</span>
          </span>
          <span className="truncate max-sm:hidden">{clinician}</span>
          <span className="truncate text-muted-foreground">{room}</span>
          <span className="text-xs font-medium">{status}</span>
        </div>
      ))}
    </div>
  )
}

function Caption({ children, note }: { children: React.ReactNode; note: string }) {
  return (
    <p className="mb-3 flex items-baseline justify-between gap-3 text-sm">
      <span className="font-pack-heading">{children}</span>
      <span className="text-xs text-muted-foreground">{note}</span>
    </p>
  )
}

export default function SkeletonDemo() {
  const [reloading, setReloading] = React.useState(false)
  const reload = () => {
    setReloading(true)
    window.setTimeout(() => setReloading(false), 1800)
  }
  return (
    <div className="grid grid-cols-1 gap-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border pb-5">
        <div className="flex items-center gap-4">
          <Skeleton shape="circle" className="size-11" />
          <div className="grid gap-2.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-2.5 w-24" />
          </div>
          <SkeletonText lines={3} className="hidden w-56 sm:grid" />
          <Skeleton shape="rect" className="hidden h-12 w-28 md:block" />
        </div>
        <button
          type="button"
          onClick={reload}
          disabled={reloading}
          className="inline-flex h-9 items-center gap-2 rounded-button border border-input px-3.5 text-sm font-medium hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.75h-2.75" />
          </svg>
          {reloading ? "Loading" : "Load again"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-8 md:grid-cols-2">
        <div>
          <Caption note="SkeletonCard">While the schedule loads</Caption>
          <SkeletonRegion label="Loading the schedule">
            <SkeletonCard rows={4} />
          </SkeletonRegion>
        </div>
        <div>
          <Caption note="The same card">Once it has arrived</Caption>
          <SkeletonRegion label="Loading the schedule" loading={reloading}>
            {reloading ? <SkeletonCard rows={4} /> : <ScheduleCard />}
          </SkeletonRegion>
        </div>

        <div>
          <Caption note="SkeletonTable">While visits load</Caption>
          <SkeletonRegion label="Loading visits" className="rounded-card border border-border bg-card">
            <SkeletonTable rows={4} columns={3} className="sm:hidden" />
            <SkeletonTable rows={4} columns={4} className="max-sm:hidden" />
          </SkeletonRegion>
        </div>
        <div>
          <Caption note="The same table">Once they have arrived</Caption>
          <SkeletonRegion
            label="Loading visits"
            loading={reloading}
            className="rounded-card border border-border bg-card text-card-foreground"
          >
            {reloading ? (
              <>
                <SkeletonTable rows={4} columns={3} className="sm:hidden" />
                <SkeletonTable rows={4} columns={4} className="max-sm:hidden" />
              </>
            ) : (
              <VisitsTable />
            )}
          </SkeletonRegion>
        </div>
      </div>
    </div>
  )
}
