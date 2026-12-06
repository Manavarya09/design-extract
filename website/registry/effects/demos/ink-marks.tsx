// Written for this library by the designlang author; no third-party code.
import * as React from "react"

import { InkMarks, type InkMarksProps } from "../ink-marks"

export default function Demo({ thumb, ...props }: InkMarksProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] place-items-center overflow-hidden px-4 text-center">
        <InkMarks {...props} className="max-w-[46rem] text-[4.25rem] leading-[1.05] font-pack-display tracking-display" />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-3 py-14 text-center sm:px-6 sm:py-20">
      <div className="flex w-full max-w-4xl flex-col items-center">
        <p className="text-sm text-muted-foreground">Harbor for clinics</p>
        <InkMarks {...props} as="h2" className="mt-1 max-w-[50rem] text-[clamp(2.1rem,7.2vw,4.5rem)] leading-[1.06] font-pack-display tracking-display" />
        <p className="max-w-[46ch] text-body text-muted-foreground">
          Patients pick their own slots, reminders go out the day before, and the waiting list fills any gap. The desk stops ringing round.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="#" className="inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            Start a free month
          </a>
          <a href="#" className="inline-flex h-11 items-center rounded-button border border-input px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            See a sample week
          </a>
        </div>
      </div>
    </div>
  )
}
