"use client"

// designlang Website pack: pricing table with monthly and yearly.
// Written for the pack; no third-party code. The billing switch is a pair of
// real radio inputs, so the arrow keys, Space and form submission all work
// without extra script.

import * as React from "react"

import { cn } from "@/lib/utils"

export type PricingPlan = {
  name: string
  description: string
  /** Price per month when billed monthly, and per month when billed yearly. */
  monthly: string
  yearly: string
  features: string[]
  cta: { label: string; href: string }
  /** One plan can be picked out. */
  featured?: boolean
  badge?: string
}

export type PricingTableProps = {
  title?: string
  description?: string
  yearlyNote?: string
  plans?: PricingPlan[]
  defaultBilling?: "monthly" | "yearly"
  className?: string
}

const defaultPlans: PricingPlan[] = [
  { name: "Solo", description: "One clinician, one room.", monthly: "$19", yearly: "$16", features: ["Online booking page", "Text reminders", "Import your calendar"], cta: { label: "Start with Solo", href: "#solo" } },
  { name: "Clinic", description: "Up to twelve clinicians sharing rooms.", monthly: "$49", yearly: "$41", features: ["Everything in Solo", "Shared calendars for every room", "Waiting list", "Intake forms"], cta: { label: "Start with Clinic", href: "#clinic" }, featured: true, badge: "Most clinics choose this" },
  { name: "Group", description: "Several sites under one account.", monthly: "$129", yearly: "$108", features: ["Everything in Clinic", "Bookings across sites", "Reports by site", "A named contact for support"], cta: { label: "Talk to us", href: "#group" } },
]

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function PricingTable({
  title = "One price per clinic, not per patient",
  description = "Every plan includes unlimited bookings and text reminders.",
  yearlyNote = "2 months free",
  plans = defaultPlans,
  defaultBilling = "monthly",
  className,
}: PricingTableProps) {
  const [billing, setBilling] = React.useState(defaultBilling)
  const name = React.useId()

  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <h2 className="text-title font-pack-display tracking-display text-balance">
              {title}
            </h2>
            <p className="mt-3 text-body text-muted-foreground">
              {description}
            </p>
          </div>

          <fieldset className="flex rounded-button border border-input p-1 text-sm">
            <legend className="sr-only">Billing period</legend>
            {(["monthly", "yearly"] as const).map((option) => (
              <label
                key={option}
                className={cn(
                  "flex h-9 cursor-pointer items-center gap-2 rounded-[calc(var(--radius-button)-2px)] px-3.5 font-medium transition-colors motion-reduce:transition-none",
                  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                  billing === option
                    ? "bg-foreground text-background"
                    : "text-muted-foreground"
                )}
              >
                <input
                  type="radio"
                  name={name}
                  value={option}
                  checked={billing === option}
                  onChange={() => setBilling(option)}
                  className="sr-only"
                />
                {option === "monthly" ? "Monthly" : "Yearly"}
                {option === "yearly" && yearlyNote ? (
                  <span className="font-normal">{yearlyNote}</span>
                ) : null}
              </label>
            ))}
          </fieldset>
        </div>

        {/* One frame with dividers, so the plans read as a table of choices. */}
        <ul className="mt-10 grid overflow-hidden rounded-card border border-border lg:grid-cols-3">
          {plans.map((plan) => (
            <li
              key={plan.name}
              className={cn(
                "flex flex-col border-border p-6 max-lg:border-b max-lg:last:border-b-0 sm:p-8 lg:border-r lg:last:border-r-0",
                plan.featured && "bg-card text-card-foreground"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xl font-pack-heading tracking-tight">
                  {plan.name}
                </h3>
                {plan.badge ? (
                  <span className="rounded-button bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                    {plan.badge}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {plan.description}
              </p>

              <p className="mt-6 flex items-baseline gap-2" aria-live="polite">
                <span className="text-display font-pack-display tracking-display">
                  {billing === "monthly" ? plan.monthly : plan.yearly}
                </span>
                <span className="text-sm text-muted-foreground">
                  a month{billing === "yearly" ? ", billed yearly" : ""}
                </span>
              </p>

              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-3">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      className="mt-0.5 size-4 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2.5 8.5 6 12l7.5-8" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <a
                href={plan.cta.href}
                className={cn(
                  "mt-8 inline-flex h-11 items-center justify-center rounded-button px-5 text-sm font-medium transition-colors motion-reduce:transition-none",
                  plan.featured
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "border border-input hover:bg-card",
                  focus
                )}
              >
                {plan.cta.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
