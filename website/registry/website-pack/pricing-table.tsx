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
  /** What every plan includes, set under the plans. */
  included?: string[]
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
  included = ["Unlimited bookings", "No charge per text", "Cancel in settings, any time"],
  defaultBilling = "monthly",
  className,
}: PricingTableProps) {
  const [billing, setBilling] = React.useState(defaultBilling)
  const name = React.useId()
  const yearly = billing === "yearly"

  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <h2 className="text-title font-pack-display tracking-display text-balance">
            {title}
          </h2>
          <p className="mt-3 text-body text-muted-foreground">{description}</p>

          <fieldset className="mt-8 grid grid-cols-2 rounded-full border border-input bg-card p-1 text-sm">
            <legend className="sr-only">Billing period</legend>
            {(["monthly", "yearly"] as const).map((option) => (
              <label
                key={option}
                className={cn(
                  "relative flex h-9 cursor-pointer items-center justify-center gap-2 rounded-full px-5 font-medium transition-colors duration-300 motion-reduce:transition-none",
                  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                  billing === option
                    ? "bg-foreground text-background"
                    : "text-card-foreground hover:bg-background"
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
              </label>
            ))}
          </fieldset>
          {yearlyNote ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Pay yearly and get {yearlyNote}.
            </p>
          ) : null}
        </div>

        <ul className="mt-12 grid items-stretch gap-4 lg:grid-cols-3 lg:gap-5">
          {plans.map((plan) => {
            const saving =
              (parseFloat(plan.monthly.replace(/[^0-9.]/g, "")) -
                parseFloat(plan.yearly.replace(/[^0-9.]/g, ""))) *
              12
            const currency = plan.monthly.replace(/[0-9.,\s]/g, "")
            return (
              <li
                key={plan.name}
                className={cn(
                  "relative flex flex-col rounded-card border p-6 sm:p-8",
                  plan.featured
                    ? "border-foreground bg-card text-card-foreground shadow-xl lg:-my-4 lg:py-12"
                    : "border-border"
                )}
              >
                {plan.badge ? (
                  <span className="absolute -top-3 left-6 inline-flex h-6 items-center rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground sm:left-8">
                    {plan.badge}
                  </span>
                ) : null}
                <h3 className="text-xl font-pack-heading tracking-tight">
                  {plan.name}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {plan.description}
                </p>

                <p className="mt-6 flex items-baseline gap-2" aria-live="polite">
                  <span className="text-display font-pack-display tracking-display tabular-nums">
                    {yearly ? plan.yearly : plan.monthly}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    a month{yearly ? ", billed yearly" : ""}
                  </span>
                </p>
                <p className="mt-1 h-5 text-sm text-muted-foreground">
                  {yearly && saving > 0 ? (
                    <>
                      <s>{plan.monthly}</s> Saves {currency}
                      {Math.round(saving)} a year
                    </>
                  ) : null}
                </p>

                <a
                  href={plan.cta.href}
                  className={cn(
                    "mt-6 inline-flex h-11 items-center justify-center rounded-button px-5 text-sm font-medium transition-colors motion-reduce:transition-none",
                    plan.featured
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "border border-input hover:bg-card",
                    focus
                  )}
                >
                  {plan.cta.label}
                </a>

                <ul className="mt-7 flex-1 space-y-3 border-t border-border pt-6 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-px grid size-5 shrink-0 place-items-center rounded-full",
                          plan.featured
                            ? "bg-primary text-primary-foreground"
                            : "border border-input"
                        )}
                      >
                        <svg
                          viewBox="0 0 12 12"
                          className="size-2.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
                        </svg>
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ul>

        {included.length ? (
          <ul className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-muted-foreground">
            {included.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-primary"
                />
                {item}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  )
}
