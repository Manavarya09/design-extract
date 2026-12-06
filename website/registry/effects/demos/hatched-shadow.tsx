import * as React from "react"

import { HatchedShadow, type HatchedShadowProps } from "../hatched-shadow"

// Soft light behind the scene: decoration only.
function Backlight() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 h-[22rem] w-[min(44rem,90%)] -translate-x-1/2 -translate-y-[60%] rounded-full bg-primary/25 blur-[100px]" />
      <div className="absolute top-1/2 left-1/2 h-[9rem] w-[min(22rem,50%)] translate-x-[5%] translate-y-[30%] rounded-full bg-ring/10 blur-[90px]" />
    </div>
  )
}

export default function Demo({ thumb, ...props }: HatchedShadowProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
        <Backlight />
        <HatchedShadow
          as="h2"
          className="relative max-w-[6.5em] text-[10rem] leading-[0.95] font-pack-display tracking-display italic"
          {...props}
          offset={(props.offset ?? 0.07) * 1.15}
        />
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16 text-center">
      <Backlight />
      <div className="relative max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor waiting list</p>
        <HatchedShadow
          as="h2"
          className="mt-4 text-display leading-[1.02] font-pack-display tracking-display italic"
          {...props}
        />
        <p className="mx-auto mt-7 max-w-[44ch] text-body text-muted-foreground">
          When a patient cancels, the slot is offered to the next person waiting. Most are taken within the hour.
        </p>
        <a href="#waiting-list" className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_0.5rem_2rem_-0.5rem_color-mix(in_oklab,var(--primary)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Turn on the waiting list
        </a>
      </div>
    </div>
  )
}
