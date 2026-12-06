// designlang Website pack: customer story card.
// Written for the pack; no third-party code. A two-part card: the headline
// number on the brand colour with a ruled pattern behind it, and the story,
// a quote and the facts beside it.

import * as React from "react"

import { cn } from "@/lib/utils"

export type CustomerStoryProps = {
  customer?: string
  metric?: { value: string; label: string }
  kicker?: string
  title?: string
  summary?: string
  quote?: { text: string; name: string; role: string }
  facts?: { term: string; detail: string }[]
  link?: { label: string; href: string }
  className?: string
}

const defaultFacts = [
  { term: "Size", detail: "4 rooms, 11 clinicians" },
  { term: "With Harbor since", detail: "March 2024" },
  { term: "Replaced", detail: "A paper diary and two phone lines" },
]

export function CustomerStory({
  customer = "Tidewater Clinic",
  metric = { value: "9 hours", label: "of front-desk phone time saved every week" },
  kicker = "Customer story",
  title = "How a four-room clinic stopped double-booking",
  summary = "Tidewater ran each room from its own diary. Moving all four into one shared calendar ended the clashes, and online booking took most of the calls with it.",
  quote = {
    text: "Having one calendar that everyone trusts ended a daily argument.",
    name: "Femi Adeyemi",
    role: "Operations",
  },
  facts = defaultFacts,
  link = { label: "Read the full story", href: "#story" },
  className,
}: CustomerStoryProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
        <article className="group grid overflow-hidden rounded-card border border-border md:grid-cols-5">
          <div className="relative isolate flex min-h-72 flex-col justify-between gap-12 overflow-hidden bg-primary p-6 text-primary-foreground sm:p-8 md:col-span-2">
            {/* Rings in the ink colour of the panel, drifting out on hover. */}
            <svg
              aria-hidden="true"
              viewBox="0 0 200 200"
              className="absolute -right-24 -top-24 -z-10 size-96 fill-none stroke-current opacity-25 transition-transform duration-700 ease-out group-hover:scale-110 motion-reduce:transition-none"
            >
              {[30, 50, 70, 90].map((radius) => (
                <circle key={radius} cx="100" cy="100" r={radius} />
              ))}
            </svg>
            <p className="flex items-center gap-2.5 text-lg font-pack-heading tracking-tight">
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-5 fill-current">
                <path d="M8 1.5 14.5 8 8 14.5 1.5 8z" />
              </svg>
              {customer}
            </p>
            <p>
              <span className="block text-display font-pack-display tracking-display">
                {metric.value}
              </span>
              <span className="mt-2 block max-w-[24ch] text-sm leading-snug">
                {metric.label}
              </span>
            </p>
          </div>

          <div className="bg-card p-6 text-card-foreground sm:p-8 md:col-span-3">
            <p className="text-sm text-muted-foreground">{kicker}</p>
            <h2 className="mt-2 max-w-[22ch] text-2xl font-pack-heading tracking-tight text-balance">
              {title}
            </h2>
            <p className="mt-3 max-w-[54ch] text-body text-muted-foreground text-pretty">
              {summary}
            </p>
            {quote ? (
              <figure className="mt-6 border-l-2 border-foreground pl-4">
                <blockquote className="font-pack-heading tracking-tight">
                  <p>“{quote.text}”</p>
                </blockquote>
                <figcaption className="mt-1 text-sm text-muted-foreground">
                  {quote.name}, {quote.role}
                </figcaption>
              </figure>
            ) : null}
            <dl className="mt-7 grid gap-x-6 gap-y-4 border-t border-border pt-5 text-sm sm:grid-cols-3">
              {facts.map((fact) => (
                <div key={fact.term}>
                  <dt className="text-muted-foreground">{fact.term}</dt>
                  <dd className="mt-0.5 font-medium">{fact.detail}</dd>
                </div>
              ))}
            </dl>
            <a
              href={link.href}
              className="group/link mt-7 inline-flex h-10 items-center gap-2 rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              {link.label}
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                className="size-3 transition-transform duration-200 group-hover/link:translate-x-0.5 motion-reduce:transition-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 6h8M6.5 2.5 10 6 6.5 9.5" />
              </svg>
            </a>
          </div>
        </article>
      </div>
    </section>
  )
}
