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
  /** Recent issues, newest first. */
  issues?: { title: string; date: string; href: string }[]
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
  issues = [
    { title: "What a four-chair practice did about no-shows", date: "May", href: "#issue-12" },
    { title: "The waiting list nobody had to manage", date: "April", href: "#issue-11" },
    { title: "Opening hours that match when people book", date: "March", href: "#issue-10" },
  ],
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
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
        <div className="grid gap-x-16 gap-y-10 rounded-card border border-border bg-card p-6 text-card-foreground sm:p-10 lg:grid-cols-2">
          <div>
            <h2 className="text-title font-pack-display tracking-display text-balance">
              {title}
            </h2>
            <p className="mt-3 max-w-[46ch] text-body text-muted-foreground text-pretty">
              {description}
            </p>

            <form onSubmit={handleSubmit} className="mt-7 max-w-md">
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
                  className="h-11 w-full min-w-0 rounded-button border border-input bg-background px-3.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:flex-1"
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
              <p role="status" className="mt-2 text-sm font-medium">
                {done ? doneMessage : null}
              </p>
            </form>
          </div>

          {issues.length ? (
            <div>
              <h3 className="text-sm text-muted-foreground">Recent issues</h3>
              <ol className="mt-3 grid gap-2">
                {issues.map((issue, index) => (
                  <li key={issue.href}>
                    <a
                      href={issue.href}
                      className="group flex items-center gap-4 rounded-card border border-border bg-background p-4 text-foreground transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-10 shrink-0 place-items-center rounded-button text-sm font-medium tabular-nums",
                          index === 0
                            ? "bg-primary text-primary-foreground"
                            : "border border-border bg-card text-card-foreground"
                        )}
                      >
                        {issues.length - index + 9}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium leading-snug">
                          {issue.title}
                        </span>
                        <span className="block text-sm text-muted-foreground">
                          {issue.date}
                        </span>
                      </span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 12 12"
                        className="size-3 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2 6h8M6.5 2.5 10 6 6.5 9.5" />
                      </svg>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
