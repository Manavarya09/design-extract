"use client"

import * as React from "react"

import { BreadcrumbTrail } from "../breadcrumb"
import { Button } from "../button"
import { SidebarShell, type ShellNavGroup } from "../sidebar-shell"

const s = {
  "aria-hidden": true,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
}
const icons = {
  today: (
    <svg {...s}>
      <circle cx="8" cy="8" r="2.75" />
      <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1 1M11.4 11.4l1 1M3.6 12.4l1-1M11.4 4.6l1-1" />
    </svg>
  ),
  calendar: (
    <svg {...s}>
      <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="2" />
      <path d="M2.25 6.75h11.5M5.5 1.75v2.5M10.5 1.75v2.5" />
    </svg>
  ),
  patients: (
    <svg {...s}>
      <circle cx="6" cy="5.5" r="2.25" />
      <path d="M2 13c0-2.2 1.8-3.75 4-3.75s4 1.55 4 3.75M10.5 3.5a2.25 2.25 0 0 1 0 4.25M11.75 9.5c1.4.5 2.25 1.8 2.25 3.5" />
    </svg>
  ),
  waiting: (
    <svg {...s}>
      <path d="M6.5 4.5h7M6.5 8h7M6.5 11.5h7" />
      <circle cx="3.25" cy="4.5" r=".75" />
      <circle cx="3.25" cy="8" r=".75" />
      <circle cx="3.25" cy="11.5" r=".75" />
    </svg>
  ),
  messages: (
    <svg {...s}>
      <path d="M2.5 4.75a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2H7.5l-3 2.5v-2.5a2 2 0 0 1-2-2v-4.5Z" />
    </svg>
  ),
  rooms: (
    <svg {...s}>
      <path d="M4 13.75V3.25a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v10.5M2.25 13.75h11.5M9.5 8v.5" />
    </svg>
  ),
  reminders: (
    <svg {...s}>
      <path d="M4 11.25V7a4 4 0 0 1 8 0v4.25l1 1.25H3l1-1.25ZM6.75 14h2.5" />
    </svg>
  ),
  reports: (
    <svg {...s}>
      <path d="M2.5 13.5h11M4.75 11V8M8 11V3.5M11.25 11V6" />
    </svg>
  ),
  settings: (
    <svg {...s}>
      <path d="M2.5 5h5M11 5h2.5M2.5 11h2.5M8.5 11h5" />
      <circle cx="9.25" cy="5" r="1.75" />
      <circle cx="6.75" cy="11" r="1.75" />
    </svg>
  ),
}

const HarborMark = (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 3.5v8.5M14 3.5v8.5M6 7.75h8" />
    <path d="M3.5 16.25c1.6 0 1.6-1.25 3.25-1.25S8.4 16.25 10 16.25s1.6-1.25 3.25-1.25 1.65 1.25 3.25 1.25" />
  </svg>
)

const Plus = (
  <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M8 3v10M3 8h10" />
  </svg>
)

const nav: ShellNavGroup[] = [
  {
    items: [
      { label: "Today", href: "#today", icon: icons.today, active: true },
      { label: "Calendar", href: "#calendar", icon: icons.calendar },
      { label: "Patients", href: "#patients", icon: icons.patients, count: 472 },
      { label: "Waiting list", href: "#waiting-list", icon: icons.waiting, count: 6, countTone: "accent" },
      { label: "Messages", href: "#messages", icon: icons.messages, count: 3 },
    ],
  },
  {
    label: "Clinic",
    items: [
      { label: "Rooms", href: "#rooms", icon: icons.rooms },
      { label: "Reminders", href: "#reminders", icon: icons.reminders },
      { label: "Reports", href: "#reports", icon: icons.reports },
      { label: "Settings", href: "#settings", icon: icons.settings },
    ],
  },
]

type Row = {
  time: string
  patient: string
  visit: string
  who: string
  room: string
  state: "Seen" | "In room" | "Arrived" | "Confirmed" | "No reply"
}

const before: Row[] = [
  { time: "09:40", patient: "Tomas Reyes", visit: "Check-up", who: "Dr Lindqvist", room: "Room 1", state: "Seen" },
  { time: "10:00", patient: "Hana Sato", visit: "Hygienist", who: "Priya Raman", room: "Room 4", state: "In room" },
  { time: "10:20", patient: "Lucia Marin", visit: "Filling", who: "Dr Okafor", room: "Room 2", state: "In room" },
]
const after: Row[] = [
  { time: "10:40", patient: "Amara Nwosu", visit: "Crown fitting", who: "Dr Okafor", room: "Room 2", state: "Arrived" },
  { time: "11:00", patient: "Idris Bello", visit: "Check-up and clean", who: "Dr Lindqvist", room: "Room 1", state: "Confirmed" },
  { time: "11:20", patient: "Freya Holm", visit: "Whitening review", who: "Priya Raman", room: "Room 4", state: "No reply" },
]

function State({ state }: { state: Row["state"] }) {
  const base = "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap"
  if (state === "Arrived")
    return <span className={`${base} bg-foreground text-background`}>Arrived</span>
  if (state === "In room")
    return (
      <span className={`${base} border border-foreground`}>
        <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
        In room
      </span>
    )
  if (state === "Confirmed")
    return <span className={`${base} border border-input`}>Confirmed</span>
  if (state === "No reply")
    return <span className={`${base} border border-dashed border-input`}>No reply</span>
  return <span className={`${base} px-0 text-muted-foreground`}>Seen</span>
}

function VisitRow({ row }: { row: Row }) {
  return (
    <li className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2.5 sm:px-5">
      <span className="text-sm tabular-nums text-muted-foreground">{row.time}</span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{row.patient}</span>
        <span className="block truncate text-sm text-muted-foreground">
          {row.visit}
          <span className="max-sm:hidden">, {row.who}, {row.room.toLowerCase()}</span>
        </span>
      </span>
      <State state={row.state} />
    </li>
  )
}

function Today() {
  return (
    <div className="grid gap-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <h1 className="text-2xl font-pack-display tracking-display">Today</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Thursday 14 May 2026. Three clinicians are in.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          Next free slot at{" "}
          <span className="font-medium tabular-nums text-foreground">11:50</span>
        </p>
      </div>

      {/* Stat tiles: one ruled panel, the first cell picked out. */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border xl:grid-cols-4">
        <div className="flex flex-col bg-foreground p-4 text-background">
          <dt className="text-sm">Visits today</dt>
          <dd className="mt-1 text-3xl leading-none font-pack-display tracking-display tabular-nums">23</dd>
          <dd className="mt-auto pt-3 text-xs">
            <span aria-hidden="true" className="mb-1.5 flex h-1 gap-0.5">
              <span className="rounded-full bg-background" style={{ width: "39%" }} />
              <span className="rounded-full bg-primary" style={{ width: "39%" }} />
              <span className="flex-1 rounded-full border border-background" />
            </span>
            9 seen, 9 confirmed, 5 to chase
          </dd>
        </div>
        {[
          { label: "In the clinic", value: "3", note: "2 in a room, 1 waiting" },
          { label: "Free slots", value: "4", note: "The longest is 50 minutes" },
          { label: "Waiting list", value: "6", note: "1 offer sent at 10:14" },
        ].map((tile) => (
          <div key={tile.label} className="flex flex-col bg-background p-4">
            <dt className="text-sm text-muted-foreground">{tile.label}</dt>
            <dd className="mt-1 text-3xl leading-none font-pack-display tracking-display tabular-nums">
              {tile.value}
            </dd>
            <dd className="mt-auto pt-3 text-xs text-muted-foreground">{tile.note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_15rem]">
        {/* Schedule */}
        <section className="overflow-hidden rounded-card border border-border">
          <header className="flex items-center justify-between gap-4 border-b border-border bg-card px-4 py-3 sm:px-5">
            <h2 className="text-sm font-pack-heading text-card-foreground">Schedule</h2>
            <a
              href="#calendar"
              className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Open the calendar
              <svg {...s} className="size-3.5">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </a>
          </header>
          <ul className="divide-y divide-border">
            {before.map((row) => (
              <VisitRow key={row.time} row={row} />
            ))}
            <li aria-label="Now, 10:32" className="relative z-10 flex h-0 items-center gap-2 border-b-0! px-4 sm:px-5">
              <span className="inline-flex h-5 items-center rounded-full bg-primary px-2 text-[0.6875rem] font-medium tabular-nums text-primary-foreground">
                10:32
              </span>
              <span aria-hidden="true" className="h-px flex-1 bg-primary" />
            </li>
            {after.map((row) => (
              <VisitRow key={row.time} row={row} />
            ))}
            <li className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2.5 sm:px-5">
              <span className="text-sm tabular-nums text-muted-foreground">11:50</span>
              <span className="truncate rounded-button border border-dashed border-input px-3 py-1.5 text-sm text-muted-foreground">
                Free for 30 minutes, room 1
              </span>
              <Button size="sm" variant="outline">Offer</Button>
            </li>
          </ul>
        </section>

        {/* Waiting list */}
        <section className="rounded-card border border-border bg-card p-4 text-card-foreground">
          <h2 className="text-sm font-pack-heading">Next on the waiting list</h2>
          <ol className="mt-3 grid gap-3 text-sm">
            {[
              ["Noor Rahimi", "Any morning, Dr Okafor"],
              ["Ravi Menon", "Any time this week"],
              ["Elena Costa", "After 16:00"],
            ].map(([name, wants], i) => (
              <li key={name} className="flex gap-2.5">
                <span
                  aria-hidden="true"
                  className="grid size-5 shrink-0 place-items-center rounded-full border border-input text-[0.6875rem] font-medium tabular-nums"
                >
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{name}</span>
                  <span className="block text-muted-foreground">{wants}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
            Noor was offered the 11:50 slot at 10:14 and has until 10:44 to answer.
          </p>
        </section>
      </div>
    </div>
  )
}

export default function SidebarShellDemo() {
  return (
    <div className="overflow-hidden rounded-card border border-border shadow-xl">
      <SidebarShell
        className="h-[40rem] md:h-[51rem]"
        brand={{ name: "Harbor", detail: "Northgate Dental", mark: HarborMark, href: "#today" }}
        nav={nav}
        user={{ name: "Joan Whitlock", detail: "Front desk", initials: "JW" }}
        onUserClick={() => {}}
        sidebarFooter={
          <div className="rounded-button border border-border bg-background p-3 text-xs">
            <p className="flex items-center gap-2 font-medium text-foreground">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
              Booking page is live
            </p>
            <p className="mt-1 text-muted-foreground">
              14 visits booked online this week.
            </p>
          </div>
        }
        title={
          <BreadcrumbTrail
            items={[
              { label: "Northgate Dental", href: "#clinic" },
              { label: "Today", href: "#today" },
            ]}
          />
        }
        search={{ placeholder: "Search patients", shortcut: "/" }}
        actions={
          <Button size="sm" leading={Plus}>
            <span className="max-sm:sr-only">New visit</span>
          </Button>
        }
      >
        <Today />
      </SidebarShell>
    </div>
  )
}
