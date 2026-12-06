"use client"

// designlang UI: billing-card.
// Written for the library; no third-party code.
// A whole billing screen: the current plan with its price, renewal date and
// seats, usage meters, the payment method, invoices with download links, and
// plan tiles for switching with the current plan marked.

import * as React from "react"

import { cn } from "@/lib/utils"

export type BillingPlan = {
  id: string
  name: string
  /** As it should be shown, for example "$49". */
  price: string
  description: string
  features: string[]
}

export type BillingUsage = {
  id: string
  label: string
  used: number
  /** Leave out when the plan sets no limit. */
  limit?: number
  note?: string
  /** Recent periods, oldest first, drawn as small bars when there is no limit. */
  trend?: number[]
  trendLabel?: string
}

export type BillingInvoice = {
  id: string
  date: string
  description: string
  amount: string
  status: "Paid" | "Due" | "Refunded"
  href: string
}

export type BillingCardProps = {
  title?: string
  account?: string
  plans?: BillingPlan[]
  currentPlanId?: string
  period?: string
  /** A date already written out, for example "1 June 2026". */
  renewsOn?: string
  /** The amount of the next invoice, as it should be shown. */
  nextInvoice?: string
  /** The month the usage figures cover. */
  usagePeriod?: string
  seats?: { used: number; total: number }
  usage?: BillingUsage[]
  paymentMethod?: { brand: string; last4: string; expires: string; name: string }
  billingEmail?: string
  invoices?: BillingInvoice[]
  /** A promise keeps the tile's button busy until it settles. */
  onChangePlan?: (planId: string) => void | Promise<void>
  onManageSeats?: () => void
  onUpdatePayment?: () => void
  onCancelPlan?: () => void
  className?: string
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const outlineButton =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-button border border-input bg-background px-3.5 text-sm font-medium text-foreground hover:bg-card"

const harborPlans: BillingPlan[] = [
  { id: "solo", name: "Solo", price: "$19", description: "One clinician, one room.", features: ["1 seat", "500 text reminders a month", "Online booking page"] },
  { id: "clinic", name: "Clinic", price: "$49", description: "Up to twelve clinicians sharing rooms.", features: ["12 seats", "2,500 text reminders a month", "Waiting list and intake forms"] },
  { id: "group", name: "Group", price: "$129", description: "Several sites under one account.", features: ["40 seats across sites", "10,000 text reminders a month", "Reports by site, named support contact"] },
]

const harborUsage: BillingUsage[] = [
  { id: "texts", label: "Text reminders", used: 1840, limit: 2500, note: "Resets on 1 June. Extra texts are 2 cents each." },
  { id: "bookings", label: "Online bookings", used: 612, trend: [96, 118, 131, 124, 142, 150, 139, 171], trendLabel: "Up from 548 in April. No limit on any plan." },
]

const harborInvoices: BillingInvoice[] = [
  { id: "INV-2026-05", date: "1 May 2026", description: "Clinic, monthly", amount: "$49.00", status: "Paid", href: "#invoice-may" },
  { id: "INV-2026-04", date: "1 Apr 2026", description: "Clinic, monthly", amount: "$49.00", status: "Paid", href: "#invoice-april" },
  { id: "INV-2026-03", date: "1 Mar 2026", description: "Clinic, monthly, 180 extra texts", amount: "$52.60", status: "Paid", href: "#invoice-march" },
  { id: "INV-2026-02", date: "1 Feb 2026", description: "Solo, monthly", amount: "$19.00", status: "Paid", href: "#invoice-february" },
]

const count = (value: number) => value.toLocaleString("en-US")

export function BillingCard({
  title = "Billing and plan",
  account = "Northgate Dental",
  plans = harborPlans,
  currentPlanId = "clinic",
  period = "a month",
  renewsOn = "1 June 2026",
  nextInvoice = "$49.00",
  usagePeriod = "May 2026",
  seats = { used: 9, total: 12 },
  usage = harborUsage,
  paymentMethod = { brand: "Visa", last4: "4242", expires: "08/28", name: "Ngozi Okafor" },
  billingEmail = "accounts@northgatedental.com",
  invoices = harborInvoices,
  onChangePlan,
  onManageSeats,
  onUpdatePayment,
  onCancelPlan,
  className,
}: BillingCardProps) {
  const id = React.useId()
  const [pending, setPending] = React.useState<string | null>(null)
  const currentIndex = Math.max(0, plans.findIndex((plan) => plan.id === currentPlanId))
  const current = plans[currentIndex]

  async function change(planId: string) {
    if (pending) return
    setPending(planId)
    try {
      await onChangePlan?.(planId)
    } finally {
      setPending(null)
    }
  }

  return (
    <div
      data-slot="billing-card"
      className={cn("overflow-hidden rounded-card border border-border bg-background text-foreground", className)}
    >
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-border px-5 py-5 sm:px-8 sm:py-6">
        <div>
          <p className="text-sm text-muted-foreground">{account}</p>
          <h1 className="mt-0.5 text-2xl font-pack-display tracking-display">{title}</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Next invoice{" "}
          <span className="font-medium tabular-nums text-foreground">
            {nextInvoice} on {renewsOn}
          </span>
        </p>
      </header>

      <div className="grid gap-10 px-5 py-8 sm:px-8">
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Current plan: the one inverted surface on the screen. */}
          <section
            data-slot="billing-plan"
            aria-labelledby={`${id}-plan`}
            className="flex flex-col rounded-card bg-foreground p-5 text-background sm:p-7 lg:col-span-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
              <div>
                <p className="text-sm">Current plan</p>
                <h2 id={`${id}-plan`} className="mt-1 text-4xl font-pack-display tracking-display">
                  {current.name}
                </h2>
                <p className="mt-2 max-w-[28ch] text-sm">{current.description}</p>
              </div>
              <div className="sm:text-right">
                <p className="flex items-baseline gap-1.5 sm:justify-end">
                  <span className="text-4xl font-pack-display tracking-display tabular-nums">{current.price}</span>
                  <span className="text-sm">{period}</span>
                </p>
                <p className="mt-2 text-sm">Renews on {renewsOn}</p>
              </div>
            </div>

            <div className="mt-7 border-t border-background/25 pt-5">
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <p className="font-medium" id={`${id}-seats`}>
                  Seats
                </p>
                <p className="tabular-nums">
                  {seats.used} of {seats.total} used, {Math.max(0, seats.total - seats.used)} free
                </p>
              </div>
              <div
                role="meter"
                aria-labelledby={`${id}-seats`}
                aria-valuemin={0}
                aria-valuemax={seats.total}
                aria-valuenow={seats.used}
                aria-valuetext={`${seats.used} of ${seats.total} seats used`}
                className="mt-3"
              >
                {seats.total <= 24 ? (
                  <div className="flex gap-1">
                    {Array.from({ length: seats.total }, (_, index) => (
                      <span key={index} className={cn("h-2.5 flex-1 rounded-full", index < seats.used ? "bg-background" : "bg-background/25")} />
                    ))}
                  </div>
                ) : (
                  <div className="h-2.5 overflow-hidden rounded-full bg-background/25">
                    <span className="block h-full rounded-full bg-background" style={{ width: `${Math.min(100, (seats.used / seats.total) * 100)}%` }} />
                  </div>
                )}
              </div>
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-6">
              <button
                type="button"
                onClick={onManageSeats}
                className="inline-flex h-10 items-center justify-center rounded-button bg-background px-4 text-sm font-medium text-foreground hover:bg-background/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
              >
                Manage seats
              </button>
              <button
                type="button"
                onClick={onCancelPlan}
                className="inline-flex h-10 items-center rounded-sm text-sm font-medium text-background underline decoration-background/50 underline-offset-4 hover:decoration-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
              >
                Cancel plan
              </button>
            </div>
          </section>

          <section
            data-slot="billing-usage"
            aria-labelledby={`${id}-usage`}
            className="rounded-card border border-border bg-card p-5 text-card-foreground sm:p-6 lg:col-span-5"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h2 id={`${id}-usage`} className="font-pack-heading">
                Usage this month
              </h2>
              <p className="text-sm text-muted-foreground">{usagePeriod}</p>
            </div>
            <ul className="mt-5 grid gap-6">
              {usage.map((item) => {
                const share = item.limit ? Math.min(1, item.used / item.limit) : 0
                const peak = Math.max(1, ...(item.trend ?? []))
                return (
                  <li key={item.id}>
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="text-sm font-medium" id={`${id}-${item.id}`}>
                        {item.label}
                      </p>
                      <p className="text-sm tabular-nums text-muted-foreground">
                        <span className="text-xl font-pack-heading text-foreground">{count(item.used)}</span>
                        {item.limit ? ` of ${count(item.limit)}` : ""}
                      </p>
                    </div>
                    {item.limit ? (
                      <>
                        <div
                          role="meter"
                          aria-labelledby={`${id}-${item.id}`}
                          aria-valuemin={0}
                          aria-valuemax={item.limit}
                          aria-valuenow={item.used}
                          aria-valuetext={`${count(item.used)} of ${count(item.limit)}, ${Math.round(share * 100)} percent`}
                          className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-input/35"
                        >
                          <span className="block h-full origin-left rounded-full bg-foreground" style={{ width: `${share * 100}%` }} />
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">
                          <span className="font-medium tabular-nums text-foreground">{Math.round(share * 100)}% used.</span>{" "}
                          {item.note}
                        </p>
                      </>
                    ) : (
                      <>
                        {item.trend ? (
                          <div aria-hidden="true" className="mt-2.5 flex h-10 items-end gap-1">
                            {item.trend.map((value, index) => (
                              <span
                                key={index}
                                className={cn(
                                  "flex-1 origin-bottom rounded-t-[3px] motion-safe:animate-pack-grow",
                                  index === item.trend!.length - 1 ? "bg-primary" : "bg-input/50"
                                )}
                                style={{ height: `${Math.max(8, (value / peak) * 100)}%` }}
                              />
                            ))}
                          </div>
                        ) : null}
                        <p className="mt-2 text-sm text-muted-foreground">{item.trendLabel ?? item.note}</p>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <section data-slot="billing-payment" aria-labelledby={`${id}-payment`}>
          <h2 id={`${id}-payment`} className="text-lg font-pack-heading tracking-tight">
            Payment method
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-card border border-border px-4 py-4 sm:px-5">
            <span aria-hidden="true" className="relative grid h-11 w-16 shrink-0 rounded-[0.5rem] border border-input bg-card p-1.5">
              <span className="h-1.5 w-full rounded-sm bg-foreground" />
              <span className="self-end text-[0.625rem] font-medium leading-none tracking-wide text-card-foreground">{paymentMethod.brand}</span>
            </span>
            <div className="min-w-[10rem] flex-1 text-sm">
              <p className="font-medium tabular-nums">
                {paymentMethod.brand} ending {paymentMethod.last4}
              </p>
              <p className="mt-0.5 tabular-nums text-muted-foreground">
                Expires {paymentMethod.expires}, {paymentMethod.name}
              </p>
            </div>
            <div className="min-w-[10rem] flex-1 text-sm">
              <p className="text-muted-foreground">Invoices are emailed to</p>
              <p className="mt-0.5 font-medium [overflow-wrap:anywhere]">{billingEmail}</p>
            </div>
            <button type="button" onClick={onUpdatePayment} className={cn(outlineButton, focus)}>
              Update card
            </button>
          </div>
        </section>

        <section data-slot="billing-invoices" aria-labelledby={`${id}-invoices`}>
          <h2 id={`${id}-invoices`} className="text-lg font-pack-heading tracking-tight">
            Invoices
          </h2>
          <div className="mt-4 overflow-hidden rounded-card border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-card text-card-foreground">
                <tr className="border-b border-border">
                  <th scope="col" className="px-4 py-2.5 font-medium sm:px-5">Date</th>
                  <th scope="col" className="hidden px-4 py-2.5 font-medium md:table-cell">Invoice</th>
                  <th scope="col" className="hidden px-4 py-2.5 font-medium sm:table-cell">For</th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium sm:px-4">Amount</th>
                  <th scope="col" className="hidden px-4 py-2.5 font-medium min-[420px]:table-cell">Status</th>
                  <th scope="col" className="px-4 py-2.5 sm:px-5">
                    <span className="sr-only">Download</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <th scope="row" className="whitespace-nowrap px-4 py-3 font-medium tabular-nums sm:px-5">
                      {invoice.date}
                    </th>
                    <td className="hidden whitespace-nowrap px-4 py-3 tabular-nums text-muted-foreground md:table-cell">{invoice.id}</td>
                    <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{invoice.description}</td>
                    <td className="px-2 py-3 text-right tabular-nums sm:px-4">{invoice.amount}</td>
                    <td className="hidden px-4 py-3 min-[420px]:table-cell">
                      <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium", invoice.status === "Due" ? "border-foreground" : "border-border")}>
                        {invoice.status === "Paid" ? (
                          <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m2.5 6.5 2.25 2.25L9.5 3.5" />
                          </svg>
                        ) : null}
                        {invoice.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right sm:px-5">
                      <a
                        href={invoice.href}
                        download
                        aria-label={`Download invoice ${invoice.id} for ${invoice.date}, PDF`}
                        className={cn("inline-flex items-center gap-1.5 rounded-sm font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground", focus)}
                      >
                        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M8 2.5v8M4.75 7.5 8 10.75l3.25-3.25M2.5 13.5h11" />
                        </svg>
                        PDF
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section data-slot="billing-plans" aria-labelledby={`${id}-plans`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id={`${id}-plans`} className="text-lg font-pack-heading tracking-tight">
              Change plan
            </h2>
            <p className="text-sm text-muted-foreground">Changes start today. You pay or are credited the difference.</p>
          </div>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {plans.map((plan, index) => {
              const isCurrent = index === currentIndex
              const up = index > currentIndex
              return (
                <li
                  key={plan.id}
                  aria-current={isCurrent ? "true" : undefined}
                  className={cn(
                    "relative flex flex-col rounded-card p-5",
                    isCurrent ? "border-2 border-foreground bg-card text-card-foreground" : "border border-border"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-base font-pack-heading">{plan.name}</h3>
                    {isCurrent ? (
                      <span className="inline-flex h-6 items-center rounded-full bg-primary px-2.5 text-xs font-medium text-primary-foreground">
                        Current plan
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-pack-display tracking-display tabular-nums">{plan.price}</span>
                    <span className="text-sm text-muted-foreground">{period}</span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                  <ul className="mt-4 grid gap-2 border-t border-border pt-4 text-sm">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-2.5">
                        <svg aria-hidden="true" viewBox="0 0 12 12" className="mt-1 size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m2.5 6.5 2.25 2.25L9.5 3.5" />
                        </svg>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-5">
                    {isCurrent ? (
                      <p className="flex h-10 items-center text-sm font-medium">Renews on {renewsOn}</p>
                    ) : (
                      <button
                        type="button"
                        aria-busy={pending === plan.id || undefined}
                        onClick={() => change(plan.id)}
                        className={cn(
                          "relative w-full",
                          up
                            ? "inline-flex h-10 items-center justify-center rounded-button bg-foreground px-3.5 text-sm font-medium text-background hover:bg-foreground/85"
                            : outlineButton,
                          focus
                        )}
                      >
                        <span className={cn("inline-flex items-center gap-2", pending === plan.id && "invisible")}>
                          {up ? "Upgrade" : "Switch"} to {plan.name}
                          {up ? (
                            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" />
                            </svg>
                          ) : null}
                        </span>
                        {pending === plan.id ? (
                          <span className="absolute inset-0 grid place-items-center">
                            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 motion-safe:animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                              <path d="M8 1.5a6.5 6.5 0 1 1-6.5 6.5" />
                            </svg>
                            <span className="sr-only">Changing plan</span>
                          </span>
                        ) : null}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
