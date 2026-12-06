"use client"

import * as React from "react"

import { Calendar, DatePicker, formatDate, weekdayOf } from "../date-picker"

const TODAY = "2026-05-11"
const closed = ["2026-05-20", "2026-05-25", "2026-06-03"]
const unavailable = (iso: string) => {
  const weekday = weekdayOf(iso)
  return weekday === 0 || weekday === 6 || closed.includes(iso)
}

const slots = ["08:45", "09:30", "10:15", "11:00", "11:45", "13:30", "14:15", "15:00", "15:45", "16:30"]
// Which times are already taken on a day: made up, but the same every time.
const taken = (iso: string, index: number) => (Number(iso.slice(8)) * 7 + index * 3) % 4 === 0

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export default function DatePickerDemo() {
  const [day, setDay] = React.useState("2026-05-14")
  const [month, setMonth] = React.useState("2026-05")
  const [time, setTime] = React.useState("11:00")
  const free = slots.filter((_, index) => !taken(day, index))
  const chosen = free.includes(time) ? time : null

  const pick = (next: string) => {
    setDay(next)
    setMonth(next.slice(0, 7))
  }

  return (
    <div className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-border px-5 py-5 sm:px-8">
        <div>
          <h2 className="text-xl font-pack-heading">Choose a time</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A 30 minute check-up with Dr Okafor at Northgate Dental.
          </p>
        </div>
        <div className="grid w-full gap-1.5 sm:w-64">
          <span id="demo-date-label" className="text-sm font-medium">
            Visit date
          </span>
          <DatePicker
            id="demo-date"
            aria-labelledby="demo-date-label demo-date"
            today={TODAY}
            min={TODAY}
            max="2026-07-31"
            unavailable={unavailable}
            value={day}
            onValueChange={pick}
          />
        </div>
      </header>

      <div className="grid md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="px-5 py-6 sm:px-8 md:w-[22rem]">
          <Calendar
            today={TODAY}
            min={TODAY}
            max="2026-07-31"
            unavailable={unavailable}
            value={day}
            onValueChange={pick}
            month={month}
            onMonthChange={setMonth}
          />
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-border pt-4 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <span className="size-1 rounded-full bg-foreground" />
              Today, Mon 11 May
            </li>
            <li>
              <span className="line-through">20</span> Closed or fully booked
            </li>
          </ul>
        </div>

        <div className="flex flex-col border-t border-border md:border-t-0 md:border-l">
          <div className="flex-1 px-5 py-6 sm:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="font-pack-heading">{formatDate(day, { long: true })}</h3>
              <p className="text-sm text-muted-foreground tabular-nums">
                {free.length} of {slots.length} times free
              </p>
            </div>

            <div role="group" aria-label={`Times on ${formatDate(day, { long: true })}`} className="mt-5 grid gap-5">
              {[
                { title: "Morning", from: 0, to: 5 },
                { title: "Afternoon", from: 5, to: 10 },
              ].map((part) => (
                <div key={part.title} className="grid gap-2 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:items-start">
                  <p className="text-sm text-muted-foreground sm:pt-2.5">{part.title}</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {slots.slice(part.from, part.to).map((slot, i) => {
                      const off = taken(day, part.from + i)
                      const on = slot === chosen
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={off}
                          aria-pressed={on}
                          aria-label={off ? `${slot}, taken` : undefined}
                          onClick={() => setTime(slot)}
                          className={`h-10 rounded-button border text-sm tabular-nums ${focus} ${
                            on
                              ? "border-primary bg-primary font-semibold text-primary-foreground"
                              : off
                                ? "cursor-not-allowed border-border text-muted-foreground line-through"
                                : "border-input bg-background text-foreground hover:border-foreground"
                          }`}
                        >
                          {slot}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            <dl className="mt-6 grid grid-cols-3 gap-x-6 border-t border-border pt-5 text-sm">
              <div>
                <dt className="text-muted-foreground">Clinician</dt>
                <dd className="mt-0.5 font-medium">Dr Okafor</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Length</dt>
                <dd className="mt-0.5 font-medium tabular-nums">30 min</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Reminder</dt>
                <dd className="mt-0.5 font-medium">By text</dd>
              </div>
            </dl>

            <p className="mt-5 text-sm text-muted-foreground">
              Nothing that suits? Join the waiting list and we will text you when an earlier time opens.
            </p>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-8">
            <p aria-live="polite" className="text-sm">
              {chosen ? (
                <>
                  <span className="font-medium tabular-nums">{formatDate(day)} at {chosen}</span>
                  <span className="text-muted-foreground"> · Room 2</span>
                </>
              ) : (
                <span className="text-muted-foreground">Pick a time to continue.</span>
              )}
            </p>
            <button
              type="button"
              disabled={!chosen}
              className={`inline-flex h-10 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50 ${focus}`}
            >
              Book this time
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
