import * as React from "react"

import { TypedLine, type TypedLineProps } from "../typed-line"

// Soft light behind the scene: decoration only.
function Backlight() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 h-[24rem] w-[min(44rem,90%)] -translate-x-1/2 -translate-y-[60%] rounded-full bg-primary/20 blur-[100px]" />
      <div className="absolute top-1/2 left-1/2 h-[10rem] w-[min(20rem,50%)] translate-x-[10%] translate-y-[20%] rounded-full bg-ring/10 blur-[90px]" />
    </div>
  )
}

export default function Demo({ thumb, ...props }: TypedLineProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center overflow-x-clip px-12">
        <Backlight />
        <h2 className="relative w-full text-[6.5rem] leading-[1] font-pack-display tracking-display">
          <span className="block text-muted-foreground">Patients can</span>
          <TypedLine {...props} phrases={["book online.", "move a visit.", "join the list."]} hold={1.1} />
        </h2>
      </div>
    )
  return (
    <div className="relative grid place-items-center overflow-x-clip px-6 py-16">
      <Backlight />
      <div className="relative w-full max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor online booking</p>
        <h2 className="mt-4 text-display font-pack-display tracking-display">
          <span className="block text-muted-foreground">Your patients can</span>
          <TypedLine {...props} />
        </h2>
        <p className="mt-6 max-w-[46ch] text-body text-muted-foreground">
          All of it from the link in their reminder, at any hour, with no account to set up.
        </p>
        <a href="#tour" className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_0.5rem_2rem_-0.5rem_color-mix(in_oklab,var(--primary)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          See the patient view
        </a>
      </div>
    </div>
  )
}
