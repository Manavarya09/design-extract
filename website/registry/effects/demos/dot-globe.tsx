import * as React from "react"

import { DotGlobe, type DotGlobeProps } from "../dot-globe"

export default function Demo(props: DotGlobeProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden">
        <DotGlobe {...rest} className="w-[620px]" />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="grid w-full max-w-5xl min-w-0 items-center gap-8 md:grid-cols-[1fr_1.1fr]">
        <div className="min-w-0 text-center md:text-left">
          <p className="text-sm text-muted-foreground">Harbor network</p>
          <h2 className="mt-3 text-title font-pack-display tracking-display text-balance">Clinics in 31 countries book with Harbor</h2>
          <p className="mx-auto mt-4 max-w-[42ch] text-body text-muted-foreground md:mx-0">
            Reminders go out in the local language and the local time. Drag the globe to turn it.
          </p>
          <a
            href="#clinics"
            className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Find a clinic
          </a>
        </div>
        <DotGlobe {...rest} className="mx-auto max-w-[30rem]" />
      </div>
    </div>
  )
}
