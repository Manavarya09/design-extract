import * as React from "react"

import { Ticker, type TickerProps } from "../ticker"

const clinics = [
  "Dental practices",
  "Physiotherapy",
  "Family doctors",
  "Opticians",
  "Veterinary clinics",
  "Dermatology",
  "Speech therapy",
  "Podiatry",
  "Osteopathy",
  "Counselling",
]

// A small four-pointed mark, drawn here, that sits between the items, with
// a little light of its own.
function Mark({ className = "size-3.5", tone = "var(--primary)" }: { className?: string; tone?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      style={{ fill: tone, filter: `drop-shadow(0 0 6px color-mix(in oklab, ${tone} 70%, transparent))` }}
      aria-hidden="true"
    >
      <path d="M8 0c.6 4.4 3.6 7.4 8 8-4.4.6-7.4 3.6-8 8-.6-4.4-3.6-7.4-8-8 4.4-.6 7.4-3.6 8-8Z" />
    </svg>
  )
}

// Every other item is filled with a run from the accent to the second accent.
const lit = {
  backgroundImage: "linear-gradient(100deg, color-mix(in oklab, var(--primary) 70%, var(--foreground)), var(--ring))",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
}

export default function Demo(props: TickerProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    // The card: only the band, in display type, set at a slight angle.
    return (
      <div className="relative grid h-[630px] w-full place-items-center overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ backgroundImage: "radial-gradient(55% 45% at 50% 50%, color-mix(in oklab, var(--primary) 34%, transparent), transparent)" }}
        />
        <div className="relative w-[120%] -rotate-6">
          <Ticker
            {...rest}
            speed={(rest.speed ?? 50) * 2.2}
            gap={(rest.gap ?? 28) * 1.8}
            label="Kinds of clinic that use Harbor"
            separator={<Mark className="size-9" tone="var(--ring)" />}
            className="gap-7 border-y border-border py-10"
          >
            {clinics.map((clinic, i) => (
              <span
                key={clinic}
                className="whitespace-nowrap pb-2 text-[5.5rem] leading-none font-pack-display tracking-display"
                style={i % 2 ? lit : undefined}
              >
                {clinic}
              </span>
            ))}
          </Ticker>
        </div>
      </div>
    )
  }
  return (
    <div className="grid min-w-0 content-center gap-12 py-16 text-center">
      <div className="mx-auto max-w-2xl px-6">
        <p className="text-sm text-muted-foreground">Harbor is at the front desk of 2,400 clinics</p>
        <h2 className="mt-3 text-display font-pack-display tracking-display text-balance">
          One diary, whatever you treat
        </h2>
        <p className="mx-auto mt-4 max-w-[44ch] text-body text-muted-foreground">
          Point at the band to slow it to a stop. Drag it, or flick it, to move it yourself.
        </p>
      </div>
      <Ticker {...rest} label="Kinds of clinic that use Harbor" separator={<Mark />} className="border-y border-border py-5">
        {clinics.map((clinic) => (
          <span key={clinic} className="whitespace-nowrap font-pack-heading text-title">
            {clinic}
          </span>
        ))}
      </Ticker>
    </div>
  )
}
