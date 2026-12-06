import * as React from "react"

import { WaveLines, type WaveLinesProps } from "../wave-lines"

export default function Demo(props: WaveLinesProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) return <WaveLines {...rest} className="size-full" />
  return (
    <WaveLines {...rest} className="grid place-items-center px-6 py-20 text-center">
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-muted-foreground">Harbor for clinics</p>
        <h2 className="mt-3 text-display font-pack-display tracking-display text-balance">
          Fill the diary without the phone calls
        </h2>
        <p className="mx-auto mt-4 max-w-[44ch] text-body text-muted-foreground">
          Patients book online, reminders go out on time, and cancelled slots are offered to the
          waiting list. Move the pointer across the lines.
        </p>
        <a
          href="#start"
          className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Start a trial
        </a>
      </div>
    </WaveLines>
  )
}
