"use client"

import * as React from "react"

import { Button } from "../button"
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerPanel,
  DrawerTitle,
} from "../drawer"

type Visit = {
  time: string
  until: string
  patient: string
  kind: string
  minutes: number
  room: string
  clinician: string
  status: "Confirmed" | "Arrived" | "Not confirmed"
}

const visits: Visit[] = [
  { time: "09:00", until: "09:30", patient: "Tomas Lindqvist", kind: "Filling", minutes: 30, room: "Room 1", clinician: "Dr Haddad", status: "Arrived" },
  { time: "09:40", until: "10:10", patient: "Priya Raman", kind: "Check-up", minutes: 30, room: "Room 2", clinician: "Dr Okafor", status: "Confirmed" },
  { time: "10:30", until: "11:10", patient: "Amara Nwosu", kind: "Check-up and clean", minutes: 40, room: "Room 2", clinician: "Dr Okafor", status: "Confirmed" },
  { time: "11:30", until: "12:30", patient: "Joel Mbeki", kind: "Crown fitting", minutes: 60, room: "Room 3", clinician: "Dr Haddad", status: "Not confirmed" },
  { time: "14:00", until: "14:45", patient: "Ines Carvalho", kind: "New patient exam", minutes: 45, room: "Room 1", clinician: "Dr Okafor", status: "Confirmed" },
  { time: "15:15", until: "15:35", patient: "Hannah Weiss", kind: "Whitening review", minutes: 20, room: "Room 2", clinician: "Dr Okafor", status: "Confirmed" },
]

const initials = (name: string) => name.split(" ").map((part) => part[0]).join("")

function Status({ status }: { status: Visit["status"] }) {
  return (
    <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-input px-2.5 text-xs font-medium whitespace-nowrap">
      <span
        aria-hidden="true"
        className={
          "size-1.5 rounded-full " +
          (status === "Not confirmed" ? "border border-foreground" : status === "Arrived" ? "bg-primary" : "bg-foreground")
        }
      />
      {status}
    </span>
  )
}

const Check = (
  <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
)

function VisitDetails({ visit, footer }: { visit: Visit; footer: React.ReactNode }) {
  const first = visit.patient.split(" ")[0]
  const confirmed = visit.status !== "Not confirmed"
  const steps = [
    { label: "Booked online", when: "Mon 4 May, 16:12", done: true },
    { label: "Reminder text sent", when: "Wed 13 May, 09:00", done: true },
    confirmed
      ? { label: `${first} replied to confirm`, when: "Wed 13 May, 09:14", done: true }
      : { label: "No reply yet", when: "A second text goes at 08:00", done: false },
    { label: "Check-in text", when: `Due Thu 14 May, an hour before`, done: false },
  ]
  return (
    <>
      <DrawerHeader className="flex items-center gap-3.5">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-sm font-semibold text-background"
        >
          {initials(visit.patient)}
        </span>
        <div className="grid min-w-0 gap-0.5">
          <DrawerTitle className="truncate">{visit.patient}</DrawerTitle>
          <DrawerDescription>
            {visit.kind}, {visit.minutes} minutes
          </DrawerDescription>
        </div>
      </DrawerHeader>

      <DrawerBody>
        <div className="grid gap-6">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-button border border-border bg-border">
          {(
            [
              ["When", `${visit.time} to ${visit.until}`, "Thursday 14 May"],
              ["Status", <Status key="s" status={visit.status} />, null],
              ["Clinician", visit.clinician, "Dentist"],
              ["Room", visit.room, "Northgate Dental"],
            ] as const
          ).map(([term, value, more]) => (
            <div key={term} className="grid content-start gap-1 bg-popover px-3.5 py-3">
              <dt className="text-xs text-muted-foreground">{term}</dt>
              <dd className="font-medium tabular-nums">{value}</dd>
              {more ? <dd className="-mt-1 text-[0.8125rem] text-muted-foreground">{more}</dd> : null}
            </div>
          ))}
        </dl>

        <section>
          <h3 className="font-pack-heading">Reminders</h3>
          <ol className="mt-3 grid">
            {steps.map((step, index) => (
              <li key={step.label} className="relative flex gap-3 pb-4 last:pb-0">
                {index < steps.length - 1 ? (
                  <span aria-hidden="true" className="absolute bottom-0 left-[9px] top-5 w-px bg-input" />
                ) : null}
                <span
                  aria-hidden="true"
                  className={
                    "relative mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full border " +
                    (step.done ? "border-foreground bg-foreground text-background" : "border-input bg-popover")
                  }
                >
                  {step.done ? Check : null}
                </span>
                <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
                  <span className={step.done ? "font-medium" : "text-muted-foreground"}>{step.label}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">{step.when}</span>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <div className="flex items-baseline justify-between">
            <h3 className="font-pack-heading">Notes</h3>
            <span className="text-xs text-muted-foreground">Dr Okafor, 2 April</span>
          </div>
          <p className="mt-2 border-l-2 border-foreground pl-3.5 leading-relaxed text-pretty">
            Prefers morning visits. Nervous about injections, so allow ten
            minutes to talk it through first. X-rays are due at this visit.
          </p>
        </section>
        </div>
      </DrawerBody>

      <DrawerFooter>{footer}</DrawerFooter>
    </>
  )
}

export default function DrawerDemo() {
  const [open, setOpen] = React.useState(false)
  const [picked, setPicked] = React.useState(2)
  const rows = React.useRef<(HTMLButtonElement | null)[]>([])

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
          <h3 className="text-xl font-pack-heading tracking-tight">Thursday 14 May</h3>
          <p className="text-sm tabular-nums text-muted-foreground">6 visits, 1 not confirmed</p>
        </div>
        <ul className="overflow-hidden rounded-card border border-border">
          {visits.map((visit, index) => (
            <li key={visit.time} className="border-b border-border last:border-b-0">
              <button
                ref={(node) => {
                  rows.current[index] = node
                }}
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  setPicked(index)
                  setOpen(true)
                }}
                className={
                  "relative flex w-full items-center gap-3 px-4 py-3 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:gap-4 " +
                  (index === picked ? "bg-card text-card-foreground" : "bg-background text-foreground hover:bg-card")
                }
              >
                {index === picked ? (
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-primary" />
                ) : null}
                <span className="w-11 shrink-0 font-medium tabular-nums">{visit.time}</span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate font-medium">{visit.patient}</span>
                  <span className="truncate text-[0.8125rem] text-muted-foreground">
                    {visit.kind}, {visit.room}
                  </span>
                </span>
                <span className="hidden sm:block">
                  <Status status={visit.status} />
                </span>
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 3.5L10.5 8 6 12.5" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
        <p className="max-w-[52ch] text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Choose a visit to open the drawer.</span>{" "}
          It comes in from the right, or from the bottom on a phone. The sheet
          beside this list is the same parts, shown still.
        </p>
      </div>

      <DrawerPanel>
        <VisitDetails
          visit={visits[2]}
          footer={
            <>
              <Button className="flex-1 text-primary-foreground">Check in</Button>
              <Button variant="outline" className="flex-1">Reschedule</Button>
              <Button variant="ghost" className="w-full font-semibold sm:w-auto">Cancel visit</Button>
            </>
          }
        />
      </DrawerPanel>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent
          // The rows open the drawer themselves, so send focus back to the one used.
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            rows.current[picked]?.focus()
          }}
        >
          <VisitDetails
            visit={visits[picked]}
            footer={
              <>
                <DrawerClose asChild>
                  <Button className="flex-1">Check in</Button>
                </DrawerClose>
                <DrawerClose asChild>
                  <Button variant="outline" className="flex-1">Reschedule</Button>
                </DrawerClose>
                <DrawerClose asChild>
                  <Button variant="ghost" className="w-full font-semibold sm:w-auto">Cancel visit</Button>
                </DrawerClose>
              </>
            }
          />
        </DrawerContent>
      </Drawer>
    </div>
  )
}
