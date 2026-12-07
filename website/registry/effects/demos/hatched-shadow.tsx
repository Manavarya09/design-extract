import * as React from "react"

import { HatchedShadow, type HatchedShadowProps } from "../hatched-shadow"

export default function Demo({ thumb, ...props }: HatchedShadowProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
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
        <a href="#waiting-list" className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Turn on the waiting list
        </a>
      </div>
    </div>
  )
}
