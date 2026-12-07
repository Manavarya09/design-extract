import * as React from "react"

import { LightBurst, type LightBurstProps } from "../light-burst"

export default function Demo(props: LightBurstProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb)
    return (
      <LightBurst
        {...rest}
        as="p"
        className="size-full"
        textClassName="text-[7rem] leading-[0.95] font-pack-display tracking-display"
      />
    )
  return (
    <div className="relative grid">
      <LightBurst {...rest} as="h2" className="size-full min-h-[30rem] py-28" />
      <p className="pointer-events-none absolute inset-x-0 bottom-14 px-6 text-center text-body text-muted-foreground">
        Harbor confirms the slot and sends the reminder. Move the pointer to move the light.
      </p>
    </div>
  )
}
