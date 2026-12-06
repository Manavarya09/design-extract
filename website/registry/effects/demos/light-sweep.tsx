import * as React from "react"

import { LightSweep, type LightSweepProps } from "../light-sweep"

// Soft light behind the scene: decoration only.
function Backlight() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 h-[24rem] w-[min(44rem,90%)] -translate-x-1/2 -translate-y-[60%] rounded-full bg-primary/20 blur-[100px]" />
      <div className="absolute top-1/2 left-1/2 h-[10rem] w-[min(20rem,50%)] translate-x-[10%] translate-y-[20%] rounded-full bg-ring/10 blur-[90px]" />
    </div>
  )
}

export default function Demo({ thumb, ...props }: LightSweepProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
        <Backlight />
        <LightSweep as="h2" className="relative text-[6.5rem] leading-[1] font-pack-display tracking-display text-balance" {...props} speed={0.75} pause={0.3} trigger="repeat" />
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16 text-center">
      <Backlight />
      <div className="relative max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor reminders</p>
        <LightSweep
          as="h2"
          className="mt-4 text-display font-pack-display tracking-display text-balance"
          {...props}
        />
        <p className="mx-auto mt-5 max-w-[46ch] text-body text-muted-foreground">
          A text the day before, with one tap to confirm or move the visit.
          {props.trigger === "hover" ? " Point at the heading to send the light across again." : null}
        </p>
        <a href="#reminders" className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_0.5rem_2rem_-0.5rem_color-mix(in_oklab,var(--primary)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Set up reminders
        </a>
      </div>
    </div>
  )
}
