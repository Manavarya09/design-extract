import * as React from "react"

import { GlitchText, type GlitchTextProps } from "../glitch-text"

export default function Demo(props: GlitchTextProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb)
    return (
      <div className="grid place-items-center overflow-hidden px-10 text-center">
        <GlitchText
          {...rest}
          as="p"
          className="text-[7.5rem] leading-[0.95] font-pack-display tracking-display text-balance"
        />
      </div>
    )
  return (
    <div className="grid place-items-center overflow-hidden px-6 py-16 text-center">
      <div className="max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor reminders</p>
        <GlitchText
          {...rest}
          as="h2"
          className="mt-4 text-display font-pack-display tracking-display text-balance"
        />
        <p className="mx-auto mt-5 max-w-[44ch] text-body text-muted-foreground">
          A text the day before and one tap to confirm. Empty chairs get offered to the waiting
          list.
        </p>
      </div>
    </div>
  )
}
