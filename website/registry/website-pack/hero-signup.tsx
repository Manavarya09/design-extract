"use client"

// designlang Website pack: hero with sign-up form.
// Written for the pack; no third-party code.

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
  className?: string
}

const defaultFacts = [
  { term: "14 days free", detail: "Every feature, no card." },
  { term: "Bring your calendar", detail: "Import from Google, Outlook or a spreadsheet." },
  { term: "Leave when you like", detail: "Cancel in settings and export your bookings." },
]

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
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <h1 className="max-w-[17ch] text-display font-pack-display tracking-display text-balance">
          {title}
        </h1>

        <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="max-w-[52ch] text-body text-muted-foreground">
              {description}
            </p>

            <form onSubmit={handleSubmit} className="mt-8 max-w-xl">
              <label htmlFor={fieldId} className="text-sm font-medium">
                {fieldLabel}
              </label>
              <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
                <input
                  id={fieldId}
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={placeholder}
                  aria-describedby={noteId}
                  className="h-12 w-full min-w-0 rounded-button sm:flex-1 border border-input bg-background px-4 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
                <button
                  type="submit"
                  className="h-12 shrink-0 rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  {submitLabel}
                </button>
              </div>
              <p id={noteId} className="mt-3 text-sm text-muted-foreground">
                {note}
              </p>
              <p role="status" className="mt-3 text-sm font-medium">
                {done ? doneMessage : null}
              </p>
            </form>
          </div>

          <dl className="self-start border-t border-border lg:col-span-5">
            {facts.map((fact) => (
              <div
                key={fact.term}
                className="grid grid-cols-[10rem_1fr] gap-4 border-b border-border py-4 text-sm max-sm:grid-cols-1 max-sm:gap-1"
              >
                <dt className="font-pack-heading">{fact.term}</dt>
                <dd className="text-muted-foreground">{fact.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
