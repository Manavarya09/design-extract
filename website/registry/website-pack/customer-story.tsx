// designlang Website pack: customer story card.
// Written for the pack; no third-party code. The clinic is made up.

import * as React from "react"

import { cn } from "@/lib/utils"

export type CustomerStoryProps = {
  customer?: string
  metric?: { value: string; label: string }
  kicker?: string
  title?: string
  summary?: string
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
  facts = defaultFacts,
  link = { label: "Read the full story", href: "#story" },
  className,
}: CustomerStoryProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
        <article className="grid overflow-hidden rounded-card border border-border md:grid-cols-5">
          <div className="flex flex-col justify-between gap-12 bg-primary p-6 text-primary-foreground sm:p-8 md:col-span-2">
            <p className="text-lg font-pack-heading tracking-tight">{customer}</p>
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
            <p className="mt-3 max-w-[54ch] text-body text-muted-foreground">
              {summary}
            </p>
            <dl className="mt-6 border-t border-border text-sm">
              {facts.map((fact) => (
                <div
                  key={fact.term}
                  className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-border py-3"
                >
                  <dt className="text-muted-foreground">{fact.term}</dt>
                  <dd className="font-medium">{fact.detail}</dd>
                </div>
              ))}
            </dl>
            <a
              href={link.href}
              className="mt-6 inline-block rounded-button text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {link.label}
            </a>
          </div>
        </article>
      </div>
    </section>
  )
}
