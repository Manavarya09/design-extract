import * as React from "react"

import { TextOnACurve, type TextOnACurveProps } from "../text-on-a-curve"

// The mark in the middle of the badge: a calendar page with a tick, drawn
// here, on a lit disc.
function Mark() {
  return (
    <span
      className="grid aspect-square w-full place-items-center rounded-full bg-primary text-primary-foreground"
      style={{
        boxShadow:
          "0 0 0 1px color-mix(in oklab, var(--ring) 55%, transparent), 0 0 3.5em color-mix(in oklab, var(--primary) 60%, transparent), inset 0 -0.6em 1.6em color-mix(in oklab, var(--ring) 28%, transparent)",
      }}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true" className="h-1/2 w-1/2" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <rect x="7" y="10" width="34" height="31" rx="5" />
        <path d="M7 19h34M16 6v8M32 6v8M17 30l5 5 9-10" />
      </svg>
    </span>
  )
}

export default function Demo(props: TextOnACurveProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    // The card: the badge in the middle, a line of the same text passing behind it.
    return (
      <div className="relative grid place-items-center overflow-hidden">
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 opacity-30">
          <TextOnACurve {...rest} shape="wave" curve={1} fontSize={64} gap={30} speed={-(rest.speed ?? 1)} className="font-semibold" />
        </div>
        <div className="relative rounded-full bg-background p-3" style={{ boxShadow: "0 0 5em 2em var(--background)" }}>
          <TextOnACurve {...rest} shape="circle" curve={1} fontSize={50} className="w-[470px] font-semibold tracking-tight">
            <Mark />
          </TextOnACurve>
        </div>
      </div>
    )
  }
  if (rest.shape === "circle") {
    return (
      <div className="grid place-items-center px-6 py-16">
        <div className="flex w-full max-w-3xl flex-col items-center gap-10 sm:flex-row sm:gap-14">
          <TextOnACurve {...rest} className="w-56 shrink-0 font-medium sm:w-64">
            <Mark />
          </TextOnACurve>
          <div className="text-center sm:text-left">
            <h2 className="text-title font-pack-heading text-balance">Open for booking, day and night</h2>
            <p className="mt-3 max-w-[40ch] text-body text-muted-foreground">
              Patients pick a time on their phone. The front desk sees it in the diary straight away. Point at the badge to hold it still.
            </p>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="grid place-items-center overflow-hidden py-16 text-center">
      <div className="w-full">
        <div className="px-6">
          <h2 className="mx-auto max-w-2xl text-display font-pack-display tracking-display text-balance">The diary that fills itself</h2>
          <p className="mx-auto mt-4 max-w-[42ch] text-body text-muted-foreground">
            Harbor takes bookings while the clinic is closed. Point at the line to hold it still.
          </p>
        </div>
        <TextOnACurve {...rest} className="mx-auto mt-8 max-w-6xl font-medium" />
      </div>
    </div>
  )
}
