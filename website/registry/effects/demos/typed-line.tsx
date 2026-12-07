import * as React from "react"

import { TypedLine, type TypedLineProps } from "../typed-line"

export default function Demo({ thumb, ...props }: TypedLineProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center overflow-x-clip px-12">
        <h2 className="relative w-full text-[6.5rem] leading-[1] font-pack-display tracking-display">
          <span className="block text-muted-foreground">Patients can</span>
          <TypedLine {...props} phrases={["book online.", "move a visit.", "join the list."]} hold={1.1} />
        </h2>
      </div>
    )
  return (
    <div className="relative grid place-items-center overflow-x-clip px-6 py-16">
      <div className="relative w-full max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor online booking</p>
        <h2 className="mt-4 text-display font-pack-display tracking-display">
          <span className="block text-muted-foreground">Your patients can</span>
          <TypedLine {...props} />
        </h2>
        <p className="mt-6 max-w-[46ch] text-body text-muted-foreground">
          All of it from the link in their reminder, at any hour, with no account to set up.
        </p>
        <a href="#tour" className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          See the patient view
        </a>
      </div>
    </div>
  )
}
