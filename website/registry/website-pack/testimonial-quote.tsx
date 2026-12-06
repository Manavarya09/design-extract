// designlang Website pack: testimonial quote.
// Written for the pack; no third-party code. The person and clinic are made up.

import * as React from "react"

import { cn } from "@/lib/utils"

export type TestimonialQuoteProps = {
  quote?: string
  name?: string
  role?: string
  /** An image URL. Without it the initials are shown. */
  avatar?: string
  result?: { value: string; label: string }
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
  role = "Practice manager, Northgate Dental",
  avatar,
  result = { value: "14% to 5%", label: "No-shows, three months before and after" },
  className,
}: TestimonialQuoteProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <figure className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-10 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
        <div className="border-l-2 border-primary pl-6 sm:pl-8 lg:col-span-8">
          <blockquote className="text-title font-pack-display tracking-display text-pretty">
            <p>“{quote}”</p>
          </blockquote>
          <figcaption className="mt-8 flex items-center gap-3.5">
            {avatar ? (
              <img
                src={avatar}
                alt=""
                className="size-11 rounded-full object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-sm font-medium text-primary-foreground"
              >
                {initialsOf(name)}
              </span>
            )}
            <span className="text-sm">
              <span className="block font-medium">{name}</span>
              <span className="block text-muted-foreground">{role}</span>
            </span>
          </figcaption>
        </div>

        {result ? (
          <div className="self-end rounded-card border border-border bg-card p-6 text-card-foreground lg:col-span-4">
            <p className="text-3xl font-pack-display tracking-display">
              {result.value}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{result.label}</p>
          </div>
        ) : null}
      </figure>
    </section>
  )
}
