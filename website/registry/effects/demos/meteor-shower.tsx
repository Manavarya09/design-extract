import * as React from "react"

import { MeteorShower, type MeteorShowerProps } from "../meteor-shower"

// Light in the corner the meteors come from. A sibling of the copy, never behind it as a parent.
function Wash() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(120%_90%_at_85%_0%,color-mix(in_oklab,var(--primary)_30%,transparent),transparent_62%)]"
    />
  )
}

export default function Demo({ thumb, ...props }: MeteorShowerProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <MeteorShower
        {...props}
        tail={(props.tail ?? 180) * 1.7}
        size={(props.size ?? 2) * 2.4}
        count={Math.round((props.count ?? 20) * 1.4)}
        className="h-[630px]"
      >
        <Wash />
      </MeteorShower>
    )
  }
  return (
    <MeteorShower
      {...props}
      className="grid place-items-center px-6 py-20 text-center"
    >
      <Wash />
      <div className="max-w-xl">
        <p className="text-sm text-muted-foreground">Harbor after hours</p>
        <h2 className="mt-4 text-display font-pack-display tracking-display text-balance">Bookings come in while the clinic sleeps</h2>
        <p className="mx-auto mt-4 max-w-[42ch] text-body text-muted-foreground">
          Patients pick a time at any hour. The front desk opens to a full day.
        </p>
        <a
          href="#start"
          className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_10px_40px_-10px_color-mix(in_oklab,var(--primary)_80%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Open your booking page
        </a>
      </div>
    </MeteorShower>
  )
}
