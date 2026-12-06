"use client"

// designlang Website pack: hero with sign-up form.
// Written for the pack; no third-party code. The phone beside the form is a
// working sample of the page a patient would see: the day and time can be
// picked with a pointer or the keyboard.

import * as React from "react"

import { cn } from "@/lib/utils"

export type HeroSignupProps = {
  title?: string
  description?: string
  fieldLabel?: string
  placeholder?: string
  submitLabel?: string
  note?: string
  doneMessage?: string
  facts?: { term: string; detail: string }[]
  /** Called with the email. Without it the form only shows the done message. */
  onSubmit?: (email: string) => void | Promise<void>
  /** Replaces the sample booking page. */
  aside?: React.ReactNode
  className?: string
}

const defaultFacts = [
  { term: "14 days free", detail: "Every feature, no card." },
  { term: "Bring your calendar", detail: "Import from Google, Outlook or a spreadsheet." },
  { term: "Leave when you like", detail: "Cancel in settings and export your bookings." },
]

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function HeroSignup({
  title = "Open your clinic for online booking this week",
  description = "Enter your work email and we will set up a booking page with your opening hours. You can take the first appointment today.",
  fieldLabel = "Work email",
  placeholder = "you@clinic.com",
  submitLabel = "Create my booking page",
  note = "We send one email to confirm the address. Nothing else unless you ask.",
  doneMessage = "Check your inbox. The confirmation link is on its way.",
  facts = defaultFacts,
  onSubmit,
  aside,
  className,
}: HeroSignupProps) {
  const [done, setDone] = React.useState(false)
  const fieldId = React.useId()
  const noteId = React.useId()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get("email") ?? "")
    await onSubmit?.(email)
    setDone(true)
  }

  return (
    <section
      className={cn("overflow-hidden bg-background text-foreground", className)}
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-x-12 gap-y-14 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
        <div className="motion-safe:animate-pack-rise lg:col-span-7">
          <h1 className="max-w-[16ch] text-display font-pack-display tracking-display text-balance">
            {title}
          </h1>
          <p className="mt-5 max-w-[50ch] text-body text-muted-foreground text-pretty">
            {description}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 max-w-xl">
            <label htmlFor={fieldId} className="text-sm font-medium">
              {fieldLabel}
            </label>
            <div className="mt-2 flex flex-col gap-2 rounded-card border border-border bg-card p-1.5 transition-shadow focus-within:shadow-md motion-reduce:transition-none sm:flex-row">
              <input
                id={fieldId}
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder={placeholder}
                aria-describedby={noteId}
                className={cn(
                  "h-11 w-full min-w-0 rounded-button border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground sm:flex-1",
                  focus
                )}
              />
              <button
                type="submit"
                className={cn(
                  "group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 motion-reduce:transition-none",
                  focus
                )}
              >
                {submitLabel}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" />
                </svg>
              </button>
            </div>
            <p id={noteId} className="mt-3 text-sm text-muted-foreground">
              {note}
            </p>
            <p role="status" className="mt-2 text-sm font-medium">
              {done ? doneMessage : null}
            </p>
          </form>

          <dl className="mt-8 grid gap-x-8 gap-y-5 border-t border-border pt-6 sm:grid-cols-3">
            {facts.map((fact) => (
              <div key={fact.term} className="text-sm">
                <dt className="font-pack-heading">{fact.term}</dt>
                <dd className="mt-1 text-muted-foreground">{fact.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="motion-safe:animate-pack-rise motion-safe:[animation-delay:150ms] lg:col-span-5">
          {aside ?? <BookingSample />}
        </div>
      </div>
    </section>
  )
}

const sampleDays = [
  { day: "Mon", date: "12", slots: ["09:00", "09:30", "11:00", "14:30"] },
  { day: "Tue", date: "13", slots: ["08:30", "10:00", "10:30", "13:00", "15:30", "16:00"] },
  { day: "Wed", date: "14", slots: ["09:30", "12:00", "16:30"] },
  { day: "Thu", date: "15", slots: ["08:00", "08:30", "11:30", "14:00", "15:00"] },
]

function BookingSample() {
  const [day, setDay] = React.useState(1)
  const [slot, setSlot] = React.useState("10:30")
  const current = sampleDays[day]

  return (
    <div className="relative mx-auto w-full max-w-[21rem]">
      {/* A second sheet behind the phone gives the stack some depth. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-6 -bottom-3 top-6 rounded-[2rem] border border-border bg-card"
      />
      <div
        role="group"
        aria-label="Sample of the booking page your patients would see"
        className="relative rounded-[2rem] border border-border bg-background p-2 shadow-2xl"
      >
        <div className="overflow-hidden rounded-[1.5rem] border border-border bg-card text-card-foreground">
          <div className="flex items-center gap-3 border-b border-border px-5 py-4">
            <span
              aria-hidden="true"
              className="grid size-10 place-items-center rounded-full bg-primary text-sm font-medium text-primary-foreground"
            >
              ND
            </span>
            <div>
              <p className="font-pack-heading leading-tight">Northgate Dental</p>
              <p className="text-xs text-muted-foreground">
                Check-up, 30 minutes
              </p>
            </div>
          </div>

          <div className="px-5 pb-5 pt-4">
            <p className="text-xs text-muted-foreground">May</p>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {sampleDays.map((item, index) => (
                <button
                  key={item.date}
                  type="button"
                  aria-pressed={index === day}
                  aria-label={`${item.day} ${item.date} May, ${item.slots.length} times free`}
                  onClick={() => {
                    setDay(index)
                    setSlot(item.slots[0])
                  }}
                  className={cn(
                    "flex flex-col items-center rounded-button border border-border bg-background py-2 text-foreground transition-colors hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background motion-reduce:transition-none",
                    focus
                  )}
                >
                  <span className="text-[0.6875rem]">{item.day}</span>
                  <span className="text-base font-medium leading-tight">
                    {item.date}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4 grid min-h-[6.25rem] grid-cols-3 content-start gap-1.5">
              {current.slots.map((time) => (
                <button
                  key={time}
                  type="button"
                  aria-pressed={time === slot}
                  onClick={() => setSlot(time)}
                  className={cn(
                    "h-9 rounded-button border border-border bg-background text-sm tabular-nums text-foreground transition-colors hover:border-foreground aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:font-medium aria-pressed:text-primary-foreground motion-reduce:transition-none",
                    focus
                  )}
                >
                  {time}
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-button border border-border bg-background px-3 py-2.5">
              <p aria-live="polite" className="text-sm text-foreground">
                <span className="block text-xs text-muted-foreground">
                  Your visit
                </span>
                {current.day} {current.date} May, {slot}
              </p>
              <span className="inline-flex h-8 items-center rounded-button bg-foreground px-3 text-xs font-medium text-background">
                Confirm
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
