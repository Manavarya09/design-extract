"use client"

import * as React from "react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../accordion"

const icon = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
}
const Clock = (
  <svg {...icon}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 4.75V8l2.25 1.5" />
  </svg>
)
const Bell = (
  <svg {...icon}>
    <path d="M4 11.25V7a4 4 0 0 1 8 0v4.25l1 1.25H3l1-1.25ZM6.75 14h2.5" />
  </svg>
)
const Queue = (
  <svg {...icon}>
    <path d="M6.5 4.5h7M6.5 8h7M6.5 11.5h7" />
    <circle cx="3.25" cy="4.5" r=".75" />
    <circle cx="3.25" cy="8" r=".75" />
    <circle cx="3.25" cy="11.5" r=".75" />
  </svg>
)
const People = (
  <svg {...icon}>
    <circle cx="6" cy="5.5" r="2.25" />
    <path d="M2 13c0-2.2 1.8-3.75 4-3.75s4 1.55 4 3.75M10.5 3.5a2.25 2.25 0 0 1 0 4.25M11.75 9.5c1.4.5 2.25 1.8 2.25 3.5" />
  </svg>
)

// A switch for the demo: a button with role="switch".
function Switch({
  label,
  defaultChecked = false,
}: {
  label: string
  defaultChecked?: boolean
}) {
  const [on, setOn] = React.useState(defaultChecked)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => setOn(!on)}
      className={
        "inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring " +
        (on ? "justify-end border-foreground bg-foreground" : "justify-start border-input bg-background")
      }
    >
      <span
        className={
          "size-4.5 rounded-full " + (on ? "bg-background" : "bg-foreground")
        }
      />
    </button>
  )
}

const days = [
  { day: "Monday to Thursday", from: "08:00", to: "18:00", open: true },
  { day: "Friday", from: "08:00", to: "16:30", open: true },
  { day: "Saturday", from: "09:00", to: "13:00", open: true },
  { day: "Sunday", from: "", to: "", open: false },
]

const reminders = [
  { title: "Text, the day before", detail: "Sent at 10:00 with a link to confirm or move the visit.", on: true },
  { title: "Text, two hours before", detail: "Only for visits that are still not confirmed.", on: true },
  { title: "Email when a visit is booked", detail: "With the address, the clinician and a calendar file.", on: false },
]

const staff = [
  { initials: "CO", name: "Dr Chidi Okafor", role: "Dentist, rooms 2 and 3" },
  { initials: "EL", name: "Dr Elsa Lindqvist", role: "Dentist, room 1" },
  { initials: "PR", name: "Priya Raman", role: "Hygienist, room 4" },
]

function Time({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-8 items-center rounded-button border border-input bg-background px-2.5 text-sm tabular-nums">
      {children}
    </span>
  )
}

export default function AccordionDemo() {
  return (
    <div className="grid items-start gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <div>
        <h2 className="text-xl font-pack-heading tracking-tight">
          Northgate Dental
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Settings for the clinic. Changes apply to new bookings.
        </p>
        <Accordion type="single" collapsible defaultValue="hours" className="mt-5">
          <AccordionItem value="hours">
            <AccordionTrigger icon={Clock} meta="Six days, from 08:00">
              Opening hours
            </AccordionTrigger>
            <AccordionContent inset>
              <ul className="divide-y divide-border rounded-button border border-border bg-background">
                {days.map((d) => (
                  <li
                    key={d.day}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5"
                  >
                    <span className="min-w-0 flex-1 basis-full font-medium sm:basis-32">{d.day}</span>
                    {d.open ? (
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Time>{d.from}</Time>
                        to
                        <Time>{d.to}</Time>
                      </span>
                    ) : (
                      <span className="flex h-8 items-center text-muted-foreground">
                        Closed
                      </span>
                    )}
                    <span className="ml-auto flex">
                      <Switch label={`Open on ${d.day}`} defaultChecked={d.open} />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-muted-foreground">
                Closed on public holidays. The next one is Monday 25 May 2026.
              </p>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="reminders">
            <AccordionTrigger icon={Bell} meta="2 of 3 switched on">
              Reminders
            </AccordionTrigger>
            <AccordionContent inset>
              <ul className="grid gap-4">
                {reminders.map((r) => (
                  <li key={r.title} className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium">{r.title}</p>
                      <p className="mt-0.5 text-muted-foreground">{r.detail}</p>
                    </div>
                    <Switch label={r.title} defaultChecked={r.on} />
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="waiting">
            <AccordionTrigger icon={Queue} meta="6 people waiting">
              Waiting list
            </AccordionTrigger>
            <AccordionContent inset>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium">Offer cancelled slots automatically</p>
                  <p className="mt-0.5 text-muted-foreground">
                    The next person in line gets a text and has 30 minutes to
                    take the slot before it moves on.
                  </p>
                </div>
                <Switch label="Offer cancelled slots automatically" defaultChecked />
              </div>
              <dl className="mt-4 grid grid-cols-3 divide-x divide-border rounded-button border border-border bg-background text-center">
                {[
                  ["6", "waiting"],
                  ["14", "slots filled in May"],
                  ["22 min", "to fill a slot"],
                ].map(([value, label]) => (
                  <div key={label} className="px-2 py-3">
                    <dd className="text-lg font-pack-heading tracking-tight tabular-nums">{value}</dd>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                  </div>
                ))}
              </dl>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="staff">
            <AccordionTrigger icon={People} meta="4 dentists, 2 hygienists">
              Staff
            </AccordionTrigger>
            <AccordionContent inset>
              <ul className="grid gap-3">
                {staff.map((s) => (
                  <li key={s.initials} className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-xs font-medium"
                    >
                      {s.initials}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{s.name}</span>
                      <span className="block truncate text-muted-foreground">{s.role}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">Takes bookings</span>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      <div>
        <h2 className="text-xl font-pack-heading tracking-tight">
          Before the first booking
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Plain rows, and several can stay open.
        </p>
        <Accordion
          type="multiple"
          look="plain"
          defaultValue={["import", "texts"]}
          className="mt-5"
        >
          <AccordionItem value="import">
            <AccordionTrigger>Can we bring our calendar across?</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">
              Yes. Harbor reads Google and Outlook calendars and brings in
              visits from today onwards. Past visits stay where they are.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="texts">
            <AccordionTrigger>Who pays for the texts?</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">
              They are part of the plan. There is no charge per text and no
              limit on how many a clinic sends.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="double">
            <AccordionTrigger>What stops a room being booked twice?</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">
              A slot is held for the patient while they fill in the form, and
              only one booking can hold a room at a time.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="leave">
            <AccordionTrigger>Can a clinician block time off?</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">
              Each clinician can block hours or whole days. Blocked time never
              appears on the booking page.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  )
}
