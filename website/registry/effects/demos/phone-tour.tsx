import * as React from "react"

import { PhoneTour, type PhoneTourProps } from "../phone-tour"

export default function Demo({ thumb, ...props }: PhoneTourProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid place-items-center px-10 py-4">
        <PhoneTour {...props} showSteps={false} phoneWidth={250} stepSeconds={Math.min(props.stepSeconds ?? 4, 2.6)} className="max-w-md" />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-4xl">
        <p className="text-sm text-muted-foreground">Harbor for patients</p>
        <h2 className="mt-2 max-w-[18ch] text-display font-pack-display tracking-display text-balance">Booked in under a minute</h2>
        <PhoneTour {...props} className="mt-8" />
      </div>
    </div>
  )
}
