import * as React from "react"

import { CountingNumber, type CountingNumberProps } from "../counting-number"

// One figure on a panel, with a lit line along its top edge.
function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="relative flex flex-col-reverse overflow-hidden rounded-card border border-border bg-card px-6 pt-7 pb-6">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px"
        style={{ background: "linear-gradient(90deg, transparent, var(--primary), var(--ring), transparent)" }}
      />
      <dt className="mt-3 text-sm text-muted-foreground">{label}</dt>
      <dd className="text-display font-pack-display tracking-display text-card-foreground">{children}</dd>
    </div>
  )
}

export default function Demo({ thumb, ...props }: CountingNumberProps & { thumb?: boolean }) {
  // The first figure takes every control; the other two share its pace.
  const pace = { duration: props.duration, easing: props.easing }
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
        <div className="relative">
          <div className="text-[13.5rem] leading-[1] font-pack-display tracking-display">
            <CountingNumber {...props} repeat={1.4} />
          </div>
          <span
            aria-hidden="true"
            className="mx-auto mt-7 block h-2.5 w-3/5 rounded-full"
            style={{ background: "linear-gradient(90deg, var(--primary), var(--ring))" }}
          />
        </div>
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16">
      <div className="relative w-full max-w-4xl">
        <p className="text-sm text-muted-foreground">Harbor, a year in</p>
        <h2 className="mt-3 max-w-[24ch] text-title font-pack-heading text-balance">What changed at the front desk</h2>
        <dl className="mt-9 grid gap-4 sm:grid-cols-3">
          <Stat label="clinics take bookings with Harbor">
            <CountingNumber {...props} />
          </Stat>
          <Stat label="fewer no-shows once reminders are on">
            <CountingNumber {...pace} value={38} suffix="%" />
          </Stat>
          <Stat label="out of 5, from patients after a visit">
            <CountingNumber {...pace} value={4.8} decimals={1} />
          </Stat>
        </dl>
      </div>
    </div>
  )
}
