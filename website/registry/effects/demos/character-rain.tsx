import * as React from "react"

import { CharacterRain, type CharacterRainProps } from "../character-rain"

export default function Demo(props: CharacterRainProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) return <CharacterRain {...rest} size={(rest.size ?? 18) * 1.5} density={(rest.density ?? 1) * 1.4} className="size-full" />
  return (
    <CharacterRain {...rest} className="grid place-items-center px-6 py-20">
      <div
        className="w-full max-w-md rounded-card border border-border bg-card p-7 text-center"
        style={{ boxShadow: "0 0 80px -20px color-mix(in oklab, var(--primary) 60%, transparent)" }}
      >
        <p className="text-sm text-muted-foreground">Harbor for developers</p>
        <h2 className="mt-3 text-title font-pack-display tracking-display text-balance">
          Every booking is an event you can read
        </h2>
        <p className="mx-auto mt-3 max-w-[38ch] text-body text-muted-foreground">
          Webhooks for new bookings, cancellations and reminders, signed and retried.
        </p>
        <a
          href="#keys"
          className="mt-6 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Get an API key
        </a>
      </div>
    </CharacterRain>
  )
}
