import * as React from "react"

import { CountingNumber, type CountingNumberProps } from "../counting-number"

// Soft light behind the scene: decoration only.
function Backlight() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 h-[24rem] w-[min(44rem,90%)] -translate-x-1/2 -translate-y-[60%] rounded-full bg-primary/20 blur-[100px]" />
      <div className="absolute top-1/2 left-1/2 h-[10rem] w-[min(20rem,50%)] translate-x-[10%] translate-y-[20%] rounded-full bg-ring/10 blur-[90px]" />
    </div>
  )
}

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
  const pace = { duration: props.duration, easing: props.easing, glow: props.glow }
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
        <Backlight />
        <div className="relative">
          <div className="text-[13.5rem] leading-[1] font-pack-display tracking-display">
            <CountingNumber {...props} repeat={1.4} />
          </div>
          <span
            aria-hidden="true"
            className="mx-auto mt-7 block h-2.5 w-3/5 rounded-full"
            style={{
              background: "linear-gradient(90deg, var(--primary), var(--ring))",
              boxShadow: "0 0 1.6rem color-mix(in oklab, var(--primary) 70%, transparent)",
            }}
          />
        </div>
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16">
      <Backlight />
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
