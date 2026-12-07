Build a React UI component called `BillingCard`: "Billing and plan".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A whole billing screen: the current plan with its price, renewal date and seats used, usage meters for text reminders and bookings, the payment method, a table of invoices with download links, and plan tiles for switching, with the current plan marked.

## How it works

A whole billing screen: the current plan with its price, renewal date and seats, usage meters, the payment method, invoices with download links, and plan tiles for switching with the current plan marked.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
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
```

## Keyboard and screen readers

Seats and usage are meters with a spoken value such as "9 of 12 seats used". Invoices are a real table with column and row headers, and each download link names its invoice. The current plan tile is marked with aria-current and visible wording, not colour alone; plan buttons report busy while a change is in flight.

## Done when

- The file exports `BillingCard` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
