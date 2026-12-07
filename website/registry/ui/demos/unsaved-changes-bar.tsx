"use client"

import * as React from "react"

import { UnsavedChangesBar, UnsavedMark, useUnsavedChanges } from "../unsaved-changes-bar"

type Profile = {
  name: string
  handle: string
  bio: string
  timezone: string
  summary: boolean
}

const stored: Profile = {
  name: "Tomas Reyes",
  handle: "dr-reyes",
  bio: "General dentist at Northgate since 2019. Nervous patients welcome.",
  timezone: "Europe/London",
  summary: true,
}

// Two fields already edited, so the bar is on show from the start.
const edited: Profile = {
  ...stored,
  bio: "General dentist at Northgate since 2019. Nervous patients and children welcome; ask for a longer first visit.",
  timezone: "Europe/Dublin",
}

const zones = [
  { value: "Europe/London", label: "London (GMT+1)" },
  { value: "Europe/Dublin", label: "Dublin (GMT+1)" },
  { value: "Europe/Lisbon", label: "Lisbon (GMT+1)" },
  { value: "Europe/Madrid", label: "Madrid (GMT+2)" },
]

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const field =
  "w-full min-w-0 rounded-button border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground sm:text-sm"
const labelClass = "flex items-center text-sm font-medium"

export default function UnsavedChangesBarDemo() {
  const form = useUnsavedChanges(stored, { initialValues: edited })
  const [failNext, setFailNext] = React.useState(false)
  const { values, set, isChanged } = form

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <div className="rounded-card border border-border bg-background">
        <header className="border-b border-border px-5 py-5 sm:px-7">
          <h2 className="text-lg font-pack-heading">Public profile</h2>
          <p className="mt-1 text-sm text-muted-foreground">What patients see on your booking page. Put a field back and the count goes down.</p>
        </header>

        <form
          className="grid gap-5 px-5 py-6 sm:grid-cols-2 sm:px-7"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="grid content-start gap-1.5">
            <label htmlFor="ucb-name" className={labelClass}>
              Name
              <UnsavedMark show={isChanged("name")} />
            </label>
            <input id="ucb-name" type="text" autoComplete="name" value={values.name} onChange={(e) => set("name", e.target.value)} className={`${field} ${focus} h-10`} />
          </div>

          <div className="grid content-start gap-1.5">
            <label htmlFor="ucb-handle" className={labelClass}>
              Booking link
              <UnsavedMark show={isChanged("handle")} />
            </label>
            <div className="flex h-10 min-w-0 items-center rounded-button border border-input bg-background focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
              <span className="pl-3 text-sm text-muted-foreground">northgate.health/</span>
              <input
                id="ucb-handle"
                type="text"
                value={values.handle}
                onChange={(e) => set("handle", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                className="h-full min-w-0 flex-1 border-0 border-input bg-transparent pr-3 text-base text-foreground outline-none sm:text-sm"
              />
            </div>
          </div>

          <div className="grid content-start gap-1.5 sm:col-span-2">
            <label htmlFor="ucb-bio" className={labelClass}>
              About you
              <UnsavedMark show={isChanged("bio")} />
            </label>
            <textarea
              id="ucb-bio"
              rows={3}
              value={values.bio}
              onChange={(e) => set("bio", e.target.value)}
              aria-describedby="ucb-bio-count"
              className={`${field} ${focus} resize-none py-2 leading-relaxed`}
            />
            <p id="ucb-bio-count" className="text-xs tabular-nums text-muted-foreground">
              {values.bio.length} of 200 characters
            </p>
          </div>

          <div className="grid content-start gap-1.5">
            <label htmlFor="ucb-zone" className={labelClass}>
              Time zone
              <UnsavedMark show={isChanged("timezone")} />
            </label>
            <select id="ucb-zone" value={values.timezone} onChange={(e) => set("timezone", e.target.value)} className={`${field} ${focus} h-10`}>
              {zones.map((zone) => (
                <option key={zone.value} value={zone.value}>
                  {zone.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-start gap-3 self-end pb-2">
            <input
              id="ucb-summary"
              type="checkbox"
              checked={values.summary}
              onChange={(e) => set("summary", e.target.checked)}
              className={`mt-0.5 size-4 shrink-0 border-input accent-foreground ${focus}`}
            />
            <label htmlFor="ucb-summary" className="text-sm">
              <span className={labelClass}>
                Weekly summary email
                <UnsavedMark show={isChanged("summary")} />
              </span>
              <span className="text-muted-foreground">Your visits for the week ahead, every Sunday.</span>
            </label>
          </div>
        </form>

        <div className="sm:px-7">
          <UnsavedChangesBar
            count={form.count}
            warnOnLeave
            saveShortcut
            onDiscard={form.discard}
            onSave={async () => {
              const sent = form.values
              // No network here: wait a moment, the way a save would.
              await new Promise((resolve) => window.setTimeout(resolve, 1100))
              if (failNext) {
                setFailNext(false)
                throw new Error("offline")
              }
              form.commit(sent)
            }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 px-1 text-sm text-muted-foreground">
        <input
          id="ucb-fail"
          type="checkbox"
          checked={failNext}
          onChange={(e) => setFailNext(e.target.checked)}
          className={`size-4 shrink-0 border-input accent-foreground ${focus}`}
        />
        <label htmlFor="ucb-fail">Make the next save fail, to see the retry message</label>
      </div>
    </div>
  )
}
