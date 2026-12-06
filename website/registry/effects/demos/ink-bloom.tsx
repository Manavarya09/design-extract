import * as React from "react"

import { InkBloom, type InkBloomProps } from "../ink-bloom"

export default function Demo(props: InkBloomProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) return <InkBloom {...rest} className="size-full" />
  return (
    <InkBloom {...rest} className="grid place-items-center px-6 py-20 text-center">
      <div className="relative max-w-2xl">
        <div
          aria-hidden="true"
          className="absolute -inset-x-16 -inset-y-12 -z-10 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--background)_92%,transparent),color-mix(in_oklab,var(--background)_78%,transparent)_55%,transparent)]"
        />
        <p className="text-sm font-medium text-muted-foreground">Harbor for clinics</p>
        <h2 className="mt-3 text-display font-pack-display tracking-display text-balance">
          Every empty slot finds a patient
        </h2>
        <p className="mx-auto mt-4 max-w-[44ch] text-body text-muted-foreground">
          When someone cancels, the waiting list is offered the slot within a minute. Move the pointer to stir the ink.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#start"
            className="inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Start a trial
          </a>
          <a
            href="#tour"
            className="inline-flex h-11 items-center rounded-button border border-input bg-background px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            See the waiting list
          </a>
        </div>
      </div>
    </InkBloom>
  )
}
