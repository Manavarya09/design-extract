import * as React from "react"

import { MarkerUnderline, type MarkerUnderlineProps } from "../marker-underline"

export default function Demo(props: MarkerUnderlineProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  const later = (rest.delay ?? 0.2) + (rest.duration ?? 0.7) * 0.8
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden p-12 text-center">
        <h2 className="max-w-[10em] text-[74px] font-semibold leading-[1.22] tracking-[-0.03em] text-balance">
          Booked in{" "}
          <MarkerUnderline {...rest} loop variant="circle" color="var(--primary)" thickness={5} className="whitespace-nowrap">
            a minute
          </MarkerUnderline>
          , and far{" "}
          <MarkerUnderline {...rest} loop seed={4} delay={later} thickness={rest.variant === "highlighter" ? rest.thickness : 6} className="whitespace-nowrap">
            fewer no-shows
          </MarkerUnderline>
        </h2>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <div className="max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor for clinics</p>
        <h2 className="mt-4 text-display font-pack-display leading-tight tracking-display text-balance">
          Patients book in <MarkerUnderline {...rest}>under a minute</MarkerUnderline>, and far fewer{" "}
          <MarkerUnderline {...rest} seed={4} delay={later}>
            forget to come
          </MarkerUnderline>
        </h2>
        <p className="mx-auto mt-6 max-w-[44ch] text-body text-muted-foreground">
          Online booking, a reminder by text the day before, and a waiting list that fills the gaps.
        </p>
      </div>
    </div>
  )
}
