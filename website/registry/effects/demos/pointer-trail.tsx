import * as React from "react"

import { PointerTrail, type PointerTrailProps } from "../pointer-trail"

// A faint ruled sheet with a soft light in the middle, drawn in CSS, so the
// trail has something to cross.
const sheet = {
  backgroundImage:
    "radial-gradient(60% 55% at 50% 45%, color-mix(in oklab, var(--primary) 22%, transparent), transparent), linear-gradient(to right, color-mix(in oklab, var(--border) 55%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--border) 55%, transparent) 1px, transparent 1px)",
  backgroundSize: "100% 100%, 56px 56px, 56px 56px",
  backgroundPosition: "center",
}

export default function Demo(props: PointerTrailProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    // The card: only the trail, drawn large, tracing its figure of eight.
    return (
      <PointerTrail
        {...rest}
        idle
        size={(rest.size ?? 14) * 3}
        length={(rest.length ?? 0.8) * 3.4}
        grid={(rest.grid ?? 28) * 2}
        className="h-[630px] w-full"
      >
        <div aria-hidden="true" className="absolute inset-0" style={sheet} />
      </PointerTrail>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-12">
      <PointerTrail {...rest} idle className="grid min-h-[24rem] w-full max-w-4xl place-items-center rounded-card border border-border bg-card px-6 py-14 text-center">
        <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-70" style={sheet} />
        <div className="max-w-xl">
          <p className="text-sm text-muted-foreground">Harbor, the day view</p>
          <h2 className="mt-3 text-display font-pack-display tracking-display text-balance">
            Drag a booking to move it
          </h2>
          <p className="mx-auto mt-4 max-w-[40ch] text-body text-muted-foreground">
            Move the pointer across this panel. It leaves a trail behind it.
          </p>
          <a
            href="#day-view"
            className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Open the day view
          </a>
        </div>
      </PointerTrail>
    </div>
  )
}
