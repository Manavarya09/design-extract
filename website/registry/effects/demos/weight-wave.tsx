import * as React from "react"

import { WeightWave, type WeightWaveProps } from "../weight-wave"

export default function Demo(props: WeightWaveProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden p-10 text-center">
        <WeightWave as="h2" className="max-w-[9em] text-[104px] leading-[1.02] tracking-[-0.03em] text-balance" {...rest} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <div className="w-full max-w-4xl">
        <p className="text-sm text-muted-foreground">Harbor reminders</p>
        <WeightWave as="h2" className="mt-4 text-display tracking-display text-balance" {...rest} />
        <p className="mx-auto mt-6 max-w-[44ch] text-body text-muted-foreground">
          Patients get a text the day before and confirm with one tap. Move the pointer along the heading.
        </p>
      </div>
    </div>
  )
}
