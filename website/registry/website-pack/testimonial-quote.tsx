// designlang Website pack: testimonial quote.
// Written for the pack; no third-party code. One long quote, with the result
// it led to drawn beside it as a before and after.

import * as React from "react"

import { cn } from "@/lib/utils"

export type TestimonialQuoteProps = {
  quote?: string
  name?: string
  role?: string
  company?: string
  /** An image URL. Without it the initials are shown. */
  avatar?: string
  /** The measured change. `before` and `after` are numbers on the same scale. */
  result?: {
    label: string
    before: { value: number; text: string; caption: string }
    after: { value: number; text: string; caption: string }
  }
  link?: { label: string; href: string }
  className?: string
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")

export function TestimonialQuote({
  quote = "We stopped calling people to confirm. The reminders did it for us in the first week, and the waiting list filled the gaps we used to lose.",
  name = "Priya Raman",
  role = "Practice manager",
  company = "Northgate Dental",
  avatar,
  result = {
    label: "Appointments missed",
    before: { value: 14, text: "14%", caption: "Three months before" },
    after: { value: 5, text: "5%", caption: "Three months after" },
  },
  link = { label: "Read how Northgate did it", href: "#story" },
  className,
}: TestimonialQuoteProps) {
  const scale = result ? Math.max(result.before.value, result.after.value) : 1
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <figure className="mx-auto grid w-full max-w-6xl items-end gap-x-16 gap-y-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-8">
          <svg
            aria-hidden="true"
            viewBox="0 0 40 30"
            className="h-8 w-auto fill-primary"
          >
            <path d="M0 30V17.5C0 7.5 5.5 1.5 15 0l1.5 4.5C11 6 8.5 9 8.5 13H16v17zm23 0V17.5C23 7.5 28.5 1.5 38 0l1.5 4.5C34 6 31.5 9 31.5 13H39v17z" />
          </svg>
          <blockquote className="mt-6 text-title font-pack-display tracking-display text-pretty">
            <p>{quote}</p>
          </blockquote>
          <figcaption className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-4">
            <span className="flex items-center gap-3.5">
              {avatar ? (
                <img
                  src={avatar}
                  alt=""
                  className="size-12 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-full bg-foreground text-sm font-medium text-background"
                >
                  {initialsOf(name)}
                </span>
              )}
              <span>
                <span className="block font-pack-heading">{name}</span>
                <span className="block text-sm text-muted-foreground">
                  {role}, {company}
                </span>
              </span>
            </span>
            {link ? (
              <a
                href={link.href}
                className="group inline-flex items-center gap-1.5 rounded-button text-sm font-medium underline decoration-input underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none sm:ml-auto"
              >
                {link.label}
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
              </a>
            ) : null}
          </figcaption>
        </div>

        {result ? (
          <div className="rounded-card border border-border bg-card p-6 text-card-foreground lg:col-span-4">
            <p className="text-sm font-medium">{result.label}</p>
            <dl className="mt-5 grid gap-4">
              {[result.before, result.after].map((side, index) => (
                <div key={side.caption}>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-sm text-muted-foreground">
                      {side.caption}
                    </dt>
                    <dd className="text-2xl font-pack-display tracking-display tabular-nums">
                      {side.text}
                    </dd>
                  </div>
                  <span
                    aria-hidden="true"
                    className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-background"
                  >
                    <span
                      style={{ width: `${(side.value / scale) * 100}%` }}
                      className={cn(
                        "rounded-full",
                        index === 1 ? "bg-primary" : "bg-muted-foreground"
                      )}
                    />
                  </span>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </figure>
    </section>
  )
}
