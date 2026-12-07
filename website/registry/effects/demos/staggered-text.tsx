import * as React from "react"

import { StaggeredText, type StaggeredTextProps } from "../staggered-text"

export default function Demo({ thumb, ...props }: StaggeredTextProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
        <StaggeredText as="h2" className="relative text-[5.5rem] leading-[1] font-pack-display tracking-display text-balance" {...props} trigger="mount" repeat={1.3} />
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16 text-center">
      <div className="relative max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor for clinics</p>
        <StaggeredText
          as="h2"
          className="mt-4 text-display font-pack-display tracking-display text-balance"
          {...props}
        />
        <p className="mx-auto mt-5 max-w-[44ch] text-body text-muted-foreground">
          Online booking, text reminders and a waiting list that fills cancelled slots by itself.
        </p>
        <a href="#trial" className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Start a trial
        </a>
      </div>
    </div>
  )
}
