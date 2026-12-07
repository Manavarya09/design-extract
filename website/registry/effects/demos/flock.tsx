import * as React from "react"

import { Flock, type FlockProps } from "../flock"

export default function Demo(props: FlockProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) return <Flock {...rest} size={(rest.size ?? 8) * 1.7} className="size-full" />
  return (
    <Flock {...rest} className="grid place-items-center px-6 py-20 text-center">
      <div className="max-w-xl">
        <h2 className="text-display font-pack-display tracking-display text-balance">
          Every clinic, moving together
        </h2>
        <p className="mx-auto mt-4 max-w-[42ch] text-body text-muted-foreground">
          Harbor keeps bookings, reminders and the waiting list in step. Move the pointer through
          the flock to scatter it.
        </p>
        <a
          href="#start"
          className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Start a trial
        </a>
      </div>
    </Flock>
  )
}
