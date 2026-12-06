import * as React from "react"

import { BeamLanes, type BeamLanesProps } from "../beam-lanes"

export default function Demo(props: BeamLanesProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) return <BeamLanes {...rest} className="size-full" />
  return (
    <BeamLanes {...rest} className="grid items-end px-6 py-14 md:items-center md:px-14">
      <div className="max-w-md rounded-card bg-background/70 p-1 md:bg-transparent">
        <h2 className="text-display font-pack-display tracking-display text-balance">
          Every channel, one diary
        </h2>
        <p className="mt-4 max-w-[40ch] text-body text-muted-foreground">
          Bookings from the website, the phone line and the waiting list all land in the same
          Harbor diary. Move the pointer up and down to steer the beam.
        </p>
        <a
          href="#start"
          className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Connect a channel
        </a>
      </div>
    </BeamLanes>
  )
}
