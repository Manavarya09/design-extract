import * as React from "react"

import { Loupe, type LoupeProps } from "../loupe"

type Visit = { row: number; span: number; who: string; what: string; tone?: "accent" | "plain" | "quiet" }

const columns: { name: string; role: string; visits: Visit[] }[] = [
  {
    name: "Dr Okafor",
    role: "General practice",
    visits: [
      { row: 1, span: 2, who: "M. Reyes", what: "Check-up", tone: "accent" },
      { row: 3, span: 1, who: "J. Sato", what: "Results" },
      { row: 5, span: 2, who: "A. Novak", what: "New patient" },
      { row: 8, span: 1, who: "Held", what: "Waiting list", tone: "quiet" },
    ],
  },
  {
    name: "Dr Lindqvist",
    role: "Paediatrics",
    visits: [
      { row: 2, span: 1, who: "T. Abara", what: "Vaccination" },
      { row: 3, span: 2, who: "L. Moreau", what: "Review", tone: "accent" },
      { row: 6, span: 1, who: "P. Dunn", what: "Follow-up" },
      { row: 7, span: 2, who: "S. Iyer", what: "Assessment" },
    ],
  },
  {
    name: "Nurse Patel",
    role: "Treatment room",
    visits: [
      { row: 1, span: 1, who: "R. Haas", what: "Bloods" },
      { row: 2, span: 1, who: "K. Mbeki", what: "Dressing" },
      { row: 4, span: 2, who: "E. Castillo", what: "Travel jabs", tone: "accent" },
      { row: 7, span: 1, who: "Held", what: "Waiting list", tone: "quiet" },
    ],
  },
  {
    name: "C. Marsh",
    role: "Physiotherapy",
    visits: [
      { row: 1, span: 2, who: "D. Okoye", what: "Knee, week 3" },
      { row: 4, span: 1, who: "H. Lund", what: "Shoulder" },
      { row: 5, span: 2, who: "B. Farrow", what: "First visit", tone: "accent" },
      { row: 8, span: 1, who: "N. Ito", what: "Back" },
    ],
  },
]

const times = ["9:00", "9:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"]

const tones = {
  accent: "bg-primary text-primary-foreground",
  plain: "border border-border bg-background text-foreground",
  quiet: "border border-dashed border-input text-muted-foreground",
}

// One morning at the clinic: small on purpose, so there is something to magnify.
function Schedule() {
  return (
    <div className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <p className="text-sm font-pack-heading">Thursday 12 June</p>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden="true" className="size-2 rounded-full bg-ring" />
          14 booked, 2 held
        </p>
      </div>
      <div className="mt-3 grid grid-cols-[2.2rem_repeat(3,minmax(0,1fr))] gap-x-2 sm:grid-cols-[2.2rem_repeat(4,minmax(0,1fr))]">
        <div className="mt-9 grid grid-rows-[repeat(8,1.75rem)] gap-y-1 text-[10px] text-muted-foreground">
          {times.map((time) => (
            <span key={time}>{time}</span>
          ))}
        </div>
        {columns.map((column, i) => (
          <div key={column.name} className={i === 3 ? "hidden sm:block" : undefined}>
            <p className="truncate text-[11px] font-medium">{column.name}</p>
            <p className="truncate text-[10px] text-muted-foreground">{column.role}</p>
            <div className="mt-1.5 grid grid-rows-[repeat(8,1.75rem)] gap-y-1">
              {column.visits.map((visit) => (
                <div
                  key={visit.row}
                  className={`flex min-w-0 flex-col justify-center rounded-md px-1.5 text-[10px] leading-tight ${tones[visit.tone ?? "plain"]}`}
                  style={{ gridRow: `${visit.row} / span ${visit.span}` }}
                >
                  <span className="truncate font-medium">{visit.who}</span>
                  <span className="truncate">{visit.what}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const frame = "rounded-card border border-border bg-card text-card-foreground shadow-[0_30px_90px_-30px_color-mix(in_oklab,var(--primary)_70%,transparent)]"

export default function Demo({ thumb, ...props }: LoupeProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] place-items-center">
        {/* The schedule is drawn at its own size and the whole card enlarged, so the small type stays in proportion. */}
        <div className="w-[30rem] scale-[1.55]">
          <Loupe {...props} zoom={(props.zoom ?? 1.6) * 1.15} size={(props.size ?? 170) * 0.95} className={frame}>
            <Schedule />
          </Loupe>
        </div>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="w-full max-w-xl">
        <h2 className="text-title font-pack-display tracking-display text-balance">The whole morning on one screen</h2>
        <p className="mt-3 max-w-[46ch] text-body text-muted-foreground">
          Four rooms, sixteen slots. Move the pointer over the schedule to read it up close.
        </p>
        <Loupe {...props} className={`mt-8 ${frame}`}>
          <Schedule />
        </Loupe>
      </div>
    </div>
  )
}
