"use client"

// designlang Website pack: newsletter sign-up.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type NewsletterProps = {
  title?: string
  description?: string
  fieldLabel?: string
  placeholder?: string
  submitLabel?: string
  note?: string
  doneMessage?: string
  lastIssue?: { label: string; href: string }
  /** Called with the email. Without it the form only shows the done message. */
  onSubmit?: (email: string) => void | Promise<void>
  className?: string
}

export function Newsletter({
  title = "Front-desk notes, once a month",
  description = "One short email on running a calmer clinic: what other practices changed and what it did to their week.",
  fieldLabel = "Email address",
  placeholder = "you@clinic.com",
  submitLabel = "Subscribe",
  note = "One email a month. Unsubscribe from any issue.",
  doneMessage = "You are on the list. The next issue goes out on the first Tuesday.",
  lastIssue = { label: "Read the last issue: what a four-chair practice did about no-shows", href: "#issue" },
  onSubmit,
  className,
}: NewsletterProps) {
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
      className={cn(
        "border-y border-border bg-card text-card-foreground",
        className
      )}
    >
      <div className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-8 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:py-16">
        <div>
          <h2 className="text-2xl font-pack-heading tracking-tight text-balance">
            {title}
          </h2>
          <p className="mt-3 max-w-[46ch] text-body text-muted-foreground">
            {description}
          </p>
          {lastIssue ? (
            <a
              href={lastIssue.href}
              className="mt-4 inline-block rounded-button text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {lastIssue.label}
            </a>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="lg:pt-1">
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
              className="h-11 w-full min-w-0 rounded-button sm:flex-1 border border-input bg-background px-3.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <button
              type="submit"
              className="h-11 shrink-0 rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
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
    </section>
  )
}
