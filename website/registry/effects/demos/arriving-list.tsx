import * as React from "react"

import { ArrivingList, type ArrivingListProps } from "../arriving-list"

type Note = {
  title: string
  detail: string
  /** Where in Harbor it came from. */
  area: string
  icon: keyof typeof icons
  tone: "accent" | "second" | "plain"
}

// Small line icons, drawn here.
const icons = {
  booked: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm4 9 2 2 4-4",
  reminder: "M6 9a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7Zm4 10a2 2 0 0 0 4 0",
  waiting: "M4 6h10M4 12h10M4 18h6M17 9l3 3-3 3M20 12h-6",
  arrived: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 11-5.7M15 18l2 2 4-4",
  paid: "M3 7h18v10H3zM3 11h18M7 15h3",
  message: "M4 5h16v11H9l-5 4z",
}

const notes: Note[] = [
  { title: "Booking confirmed", detail: "Amara Okafor, check-up with Dr Lindqvist, Thursday 10:30", area: "Diary", icon: "booked", tone: "accent" },
  { title: "Reminder sent", detail: "14 text reminders for tomorrow's appointments", area: "Texts", icon: "reminder", tone: "plain" },
  { title: "Slot filled from the waiting list", detail: "Cancelled 15:00 hygiene visit taken by Tomas Reyes", area: "Waiting list", icon: "waiting", tone: "second" },
  { title: "Patient checked in", detail: "Priya Nair is in the waiting room, 6 minutes early", area: "Front desk", icon: "arrived", tone: "plain" },
  { title: "Deposit paid", detail: "Card on file charged for the 11:15 consultation", area: "Payments", icon: "paid", tone: "accent" },
  { title: "Reply received", detail: "Jonas Weber confirmed Friday 09:00 by text", area: "Texts", icon: "message", tone: "second" },
  { title: "Booking moved", detail: "Elena Marsh changed Monday 14:00 to Tuesday 16:30", area: "Diary", icon: "booked", tone: "plain" },
]

const tiles = {
  accent: { backgroundImage: "linear-gradient(140deg, var(--primary), color-mix(in oklab, var(--primary) 55%, var(--ring)))", color: "var(--primary-foreground)", boxShadow: "0 0.4rem 1.4rem -0.3rem color-mix(in oklab, var(--primary) 80%, transparent)" },
  second: { backgroundImage: "linear-gradient(140deg, color-mix(in oklab, var(--ring) 80%, var(--primary)), var(--ring))", color: "var(--background)", boxShadow: "0 0.4rem 1.4rem -0.4rem color-mix(in oklab, var(--ring) 70%, transparent)" },
  plain: { backgroundColor: "color-mix(in oklab, var(--foreground) 10%, var(--card))", color: "var(--foreground)" },
}

function NoteCard({ note, big }: { note: Note; big: boolean }) {
  return (
    <div
      className={`flex items-center rounded-card border border-border bg-card text-left ${big ? "gap-5 p-5" : "gap-3.5 p-3.5"}`}
      style={{
        boxShadow: "inset 0 1px 0 color-mix(in oklab, var(--foreground) 12%, transparent), 0 1rem 2.5rem -1.2rem color-mix(in oklab, var(--foreground) 22%, transparent)",
      }}
    >
      <span className={`grid shrink-0 place-items-center rounded-button ${big ? "size-16" : "size-10"}`} style={tiles[note.tone]}>
        <svg viewBox="0 0 24 24" className={big ? "size-8" : "size-5"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={icons[note.icon]} />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={`truncate font-pack-heading ${big ? "text-[1.6rem] leading-tight" : "text-sm"}`}>{note.title}</span>
          <span className={`ml-auto shrink-0 text-muted-foreground ${big ? "text-lg" : "text-xs"}`}>{note.area}</span>
        </span>
        <span className={`block truncate text-muted-foreground ${big ? "mt-1 text-xl" : "mt-0.5 text-sm"}`}>{note.detail}</span>
      </span>
    </div>
  )
}

function Backlight() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 h-[26rem] w-[min(40rem,90%)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/25 blur-[110px]" />
      <div className="absolute top-1/2 left-1/2 h-[10rem] w-[min(18rem,50%)] translate-x-[30%] translate-y-[40%] rounded-full bg-ring/10 blur-[90px]" />
    </div>
  )
}

export default function Demo(props: ArrivingListProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb)
    return (
      <div className="relative grid h-[630px] place-items-center overflow-hidden px-16">
        <Backlight />
        <ArrivingList {...rest} visible={4} interval={Math.min(rest.interval ?? 1.6, 1.4)} label="Front desk activity" className="relative gap-4">
          {notes.map((note) => (
            <NoteCard key={note.title} note={note} big />
          ))}
        </ArrivingList>
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16">
      <Backlight />
      <div className="relative grid w-full max-w-4xl items-center gap-10 md:grid-cols-[1fr_1.1fr] grid-cols-[minmax(0,1fr)]">
        <div className="min-w-0 text-center md:text-left">
          <p className="text-sm text-muted-foreground">Harbor, live at the front desk</p>
          <h2 className="mt-3 text-title font-pack-display tracking-display text-balance">The diary looks after itself</h2>
          <p className="mx-auto mt-4 max-w-[40ch] text-body text-muted-foreground md:mx-0">
            Bookings, reminders and filled cancellations arrive as they happen. Point at the list to hold it still.
          </p>
        </div>
        <ArrivingList {...rest} label="Front desk activity" className="mx-auto max-w-md min-w-0">
          {notes.map((note) => (
            <NoteCard key={note.title} note={note} big={false} />
          ))}
        </ArrivingList>
      </div>
    </div>
  )
}
