import * as React from "react"

import { Button } from "../button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs"

const visits = [
  { day: "21", month: "May", time: "09:40", what: "Check-up and clean", who: "Dr Okafor", room: "Room 2", state: "Confirmed", next: true },
  { day: "12", month: "May", time: "14:15", what: "Filling, upper left", who: "Dr Okafor", room: "Room 2", state: "Attended" },
  { day: "02", month: "Mar", time: "11:00", what: "Check-up", who: "Dr Lindqvist", room: "Room 1", state: "Attended" },
  { day: "16", month: "Jan", time: "08:20", what: "Emergency visit", who: "Dr Okafor", room: "Room 3", state: "Attended" },
]

const week = [
  { day: "Mon", booked: 21, free: 3 },
  { day: "Tue", booked: 18, free: 6 },
  { day: "Wed", booked: 23, free: 1 },
  { day: "Thu", booked: 23, free: 4 },
  { day: "Fri", booked: 14, free: 8 },
]

const Plus = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M8 3v10M3 8h10" />
  </svg>
)

function Check() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
    </svg>
  )
}

function Bars({ scale }: { scale: number }) {
  return (
    <div className="grid grid-cols-5 items-end gap-2 sm:gap-3">
      {week.map((d) => (
        <div key={d.day} className="grid gap-1.5">
          <div className="flex h-24 flex-col justify-end gap-0.5">
            <div
              className="rounded-t-sm border border-b-0 border-dashed border-input"
              style={{ height: `${d.free * scale}%` }}
            />
            <div
              className={d.day === "Thu" ? "rounded-t-sm bg-primary" : "rounded-t-sm bg-foreground"}
              style={{ height: `${d.booked * scale}%` }}
            />
          </div>
          <div className="text-center text-xs text-muted-foreground">
            {d.day}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function TabsDemo() {
  return (
    <div className="grid gap-5">
      {/* Underline: a patient record */}
      <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-4 p-5 sm:p-6">
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-button bg-foreground text-base font-pack-heading text-background"
          >
            AN
          </span>
          <div className="min-w-0 flex-1 basis-48">
            <h2 className="text-xl font-pack-heading tracking-tight">
              Amara Nwosu
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Born 3 March 1988, patient 10482, Northgate Dental
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline">Message</Button>
            <Button size="sm" leading={Plus}>Book a visit</Button>
          </div>
        </header>

        <Tabs defaultValue="visits">
          <TabsList aria-label="Patient record" className="px-5 sm:px-6">
            <TabsTrigger value="visits" count={6}>Visits</TabsTrigger>
            <TabsTrigger value="notes" count={3}>Notes</TabsTrigger>
            <TabsTrigger value="forms" count={1}>Forms</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
          </TabsList>

          <TabsContent value="visits" className="bg-background">
            <ul className="divide-y divide-border">
              {visits.map((v) => (
                <li
                  key={v.day + v.month}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3.5 sm:px-6"
                >
                  <div
                    className={
                      v.next
                        ? "grid w-12 justify-items-center rounded-button bg-primary py-1.5 text-primary-foreground"
                        : "grid w-12 justify-items-center rounded-button border border-border py-1.5"
                    }
                  >
                    <span className="text-base leading-tight font-pack-heading tabular-nums">
                      {v.day}
                    </span>
                    <span className="text-[0.6875rem] leading-tight">{v.month}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{v.what}</p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      <span className="tabular-nums">{v.time}</span> with {v.who}
                      <span className="hidden sm:inline">, {v.room}</span>
                    </p>
                  </div>
                  {v.next ? (
                    <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-foreground px-2.5 text-xs font-medium text-background">
                      <Check />
                      {v.state}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">{v.state}</span>
                  )}
                </li>
              ))}
            </ul>
            <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground sm:px-6">
              Two earlier visits in 2025. The last missed visit was on 4 November.
            </p>
          </TabsContent>

          <TabsContent value="notes" className="bg-background p-5 sm:p-6">
            <ul className="grid gap-4 text-sm">
              <li>
                <p className="font-medium">12 May, Dr Okafor</p>
                <p className="mt-1 text-muted-foreground">
                  Composite filling placed, upper left six. Review bite at the next check-up.
                </p>
              </li>
              <li>
                <p className="font-medium">2 March, Dr Lindqvist</p>
                <p className="mt-1 text-muted-foreground">
                  Prefers morning visits. Reminders by text, not email.
                </p>
              </li>
              <li>
                <p className="font-medium">16 January, Dr Okafor</p>
                <p className="mt-1 text-muted-foreground">
                  Seen the same day for a chipped tooth. Temporary repair held.
                </p>
              </li>
            </ul>
          </TabsContent>

          <TabsContent value="forms" className="bg-background p-5 sm:p-6">
            <p className="text-sm font-medium">Medical history, 2026</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Sent on 14 May and not yet filled in. It is due before the visit on 21 May.
            </p>
            <Button size="sm" variant="outline" className="mt-4">Send again</Button>
          </TabsContent>

          <TabsContent value="billing" className="bg-background p-5 sm:p-6">
            <dl className="grid max-w-sm grid-cols-[1fr_auto] gap-y-2 text-sm">
              <dt className="text-muted-foreground">Filling, 12 May</dt>
              <dd className="tabular-nums">$140.00</dd>
              <dt className="text-muted-foreground">Paid by card, 12 May</dt>
              <dd className="tabular-nums">$140.00</dd>
              <dt className="border-t border-border pt-2 font-medium">Balance</dt>
              <dd className="border-t border-border pt-2 font-medium tabular-nums">$0.00</dd>
            </dl>
          </TabsContent>
        </Tabs>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Pills: a segmented control */}
        <section className="rounded-card border border-border p-5 sm:p-6">
          <Tabs variant="pills" defaultValue="week">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-pack-heading tracking-tight">
                Bookings
              </h3>
              <TabsList aria-label="Period">
                <TabsTrigger value="day">Day</TabsTrigger>
                <TabsTrigger value="week">Week</TabsTrigger>
                <TabsTrigger value="month">Month</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="day" className="mt-5">
              <p className="text-sm text-muted-foreground">
                <span className="text-2xl font-pack-heading tracking-tight text-foreground tabular-nums">23</span>{" "}
                visits on Thursday 14 May, 4 slots free
              </p>
              <div className="mt-5"><Bars scale={2.2} /></div>
            </TabsContent>
            <TabsContent value="week" className="mt-5">
              <p className="text-sm text-muted-foreground">
                <span className="text-2xl font-pack-heading tracking-tight text-foreground tabular-nums">99</span>{" "}
                visits from 11 to 15 May, 22 slots free
              </p>
              <div className="mt-5"><Bars scale={3.2} /></div>
            </TabsContent>
            <TabsContent value="month" className="mt-5">
              <p className="text-sm text-muted-foreground">
                <span className="text-2xl font-pack-heading tracking-tight text-foreground tabular-nums">412</span>{" "}
                visits in May so far, 61 slots free
              </p>
              <div className="mt-5"><Bars scale={2.7} /></div>
            </TabsContent>
          </Tabs>
        </section>

        {/* Vertical */}
        <section className="rounded-card border border-border p-5 sm:p-6">
          <h3 className="text-base font-pack-heading tracking-tight">
            Clinic settings
          </h3>
          <Tabs variant="vertical" defaultValue="reminders" className="mt-5">
            <TabsList aria-label="Clinic settings" className="w-32 sm:w-40">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="reminders" count={2}>Reminders</TabsTrigger>
              <TabsTrigger value="rooms">Rooms</TabsTrigger>
              <TabsTrigger value="team" count={9}>Team</TabsTrigger>
            </TabsList>
            <TabsContent value="profile" className="text-sm">
              <p className="font-medium">Northgate Dental</p>
              <p className="mt-1 text-muted-foreground">
                14 Canal Street. Open Monday to Friday, 08:00 to 18:00.
              </p>
            </TabsContent>
            <TabsContent value="reminders" className="text-sm">
              <dl className="grid gap-3">
                <div>
                  <dt className="font-medium">Text, the day before</dt>
                  <dd className="mt-0.5 text-muted-foreground">
                    Sent at 10:00 with a link to confirm or move.
                  </dd>
                </div>
                <div className="border-t border-border pt-3">
                  <dt className="font-medium">Text, two hours before</dt>
                  <dd className="mt-0.5 text-muted-foreground">
                    Only for visits that are not yet confirmed.
                  </dd>
                </div>
              </dl>
            </TabsContent>
            <TabsContent value="rooms" className="text-sm">
              <p className="font-medium">Four rooms</p>
              <p className="mt-1 text-muted-foreground">
                Rooms 1 to 3 take any visit. Room 4 is kept for the hygienist.
              </p>
            </TabsContent>
            <TabsContent value="team" className="text-sm">
              <p className="font-medium">Nine people</p>
              <p className="mt-1 text-muted-foreground">
                Four dentists, two hygienists and three at the front desk.
              </p>
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </div>
  )
}
