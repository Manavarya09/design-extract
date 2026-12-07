// Written for this library by the designlang author; no third-party code.
import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { TuckingBar, type TuckingBarProps } from "../tucking-bar"

const VISITS = [
  { time: "9:00", who: "MO", what: "Check-up", room: "Room 2", share: 62 },
  { time: "9:40", who: "JL", what: "Hygienist", room: "Room 1", share: 48 },
  { time: "10:20", who: "PR", what: "First visit", room: "Room 2", share: 78 },
  { time: "11:00", who: "TB", what: "Follow-up", room: "Room 3", share: 40 },
  { time: "13:30", who: "AS", what: "Check-up", room: "Room 1", share: 56 },
]

// The picture on the page: today's diary, drawn.
function Diary({ large = false }: { large?: boolean }) {
  return (
    <div className={`rounded-card border border-border bg-card ${large ? "p-7" : "p-5"}`}>
      <div className={`flex items-baseline justify-between ${large ? "text-xl" : "text-sm"}`}>
        <p className="font-medium">Thursday 14 May</p>
        <p className="text-muted-foreground tabular-nums">5 of 12 slots taken</p>
      </div>
      <ul className={large ? "mt-5 grid gap-3" : "mt-4 grid gap-2"}>
        {VISITS.map((visit, i) => (
          <li key={visit.time} className={`flex items-center gap-3 rounded-lg border border-border ${large ? "px-4 py-3 text-lg" : "px-3 py-2 text-sm"}`}>
            <span className="w-[3.2em] shrink-0 text-muted-foreground tabular-nums">{visit.time}</span>
            <span
              aria-hidden="true"
              className={`grid shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground ${large ? "size-10 text-sm" : "size-7 text-[0.65rem]"}`}
              style={{ opacity: i === 2 ? 1 : 0.82 }}
            >
              {visit.who}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">{visit.what}</span>
            <span aria-hidden="true" className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-input sm:block">
              <span className="block h-full rounded-full" style={{ width: `${visit.share}%`, background: "var(--ring)" }} />
            </span>
            <span className="shrink-0 text-muted-foreground">{visit.room}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const POINTS = [
  { figure: "34%", title: "Fewer missed visits", body: "A text goes out the day before. One tap confirms the visit or gives the slot back." },
  { figure: "9 in 10", title: "Cancelled slots refilled", body: "When a slot comes free, the next person on the waiting list is offered it." },
  { figure: "62%", title: "Booked without a call", body: "Patients pick a free slot from your own diary at any hour of the day." },
]

function Hours() {
  return (
    <div className="rounded-[20px] bg-primary px-5 py-4 text-primary-foreground">
      <p className="text-sm font-medium opacity-80">Front desk</p>
      <p className="mt-0.5 text-xl font-semibold tracking-tight">Open 8 to 6, Monday to Friday</p>
      <p className="mt-1 text-sm opacity-80">Online booking stays open all night.</p>
    </div>
  )
}

export default function Demo({ thumb, ...props }: TuckingBarProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <ScrollBox className="h-[630px]" label="A page scrolling under a bar that tucks">
        <TuckingBar {...props} menuExtra={<Hours />} />
        <div className="px-10 pt-32 pb-16">
          <p className="max-w-[13ch] text-[4.5rem] leading-[0.98] font-pack-display tracking-display">A diary that fills itself</p>
          <div className="mt-10">
            <Diary large />
          </div>
          <div className="mt-10">
            <Diary large />
          </div>
        </div>
      </ScrollBox>
    )

  return (
    <ScrollBox className="h-[38rem]" label="Harbor, the home page; scroll to see the bar tuck">
      <TuckingBar {...props} menuExtra={<Hours />} />
      <div id="top" className="mx-auto max-w-5xl px-6 pt-32 pb-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="text-sm text-muted-foreground">Booking for small clinics</p>
            <h2 className="mt-3 max-w-[13ch] text-display font-pack-display tracking-display text-balance">A diary that fills itself</h2>
            <p className="mt-4 max-w-[46ch] text-body text-muted-foreground">
              Scroll this panel. After a short way the bar tucks into a narrower pill, and it opens out again at the top. On a narrow screen the links sit behind the menu button.
            </p>
          </div>
          <Diary />
        </div>

        <div id="how" className="mt-20 grid gap-6 sm:grid-cols-3">
          {POINTS.map((point) => (
            <div key={point.title} className="rounded-card border border-border bg-card p-6">
              <p className="text-title font-pack-heading tabular-nums">{point.figure}</p>
              <p className="mt-3 font-medium">{point.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{point.body}</p>
            </div>
          ))}
        </div>

        <div id="pricing" className="mt-20 grid gap-8 rounded-card border border-border p-8 sm:grid-cols-[1.2fr_1fr] sm:items-center">
          <div>
            <p className="max-w-[20ch] text-title font-pack-heading text-balance">One price for the whole practice</p>
            <p className="mt-3 max-w-[44ch] text-body text-muted-foreground">
              49 a month covers every room and everyone on the desk. Text reminders are included up to 2,000 a month.
            </p>
          </div>
          <ul className="grid gap-3 text-sm">
            {["Unlimited rooms and staff", "Waiting list and reminders", "Set up in one afternoon"].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-ring" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ScrollBox>
  )
}
