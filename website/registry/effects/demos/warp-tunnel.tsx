import * as React from "react"

import { WarpTunnel, type WarpTunnelProps } from "../warp-tunnel"

export default function Demo({ thumb, ...props }: WarpTunnelProps & { thumb?: boolean }) {
  if (thumb) return <WarpTunnel {...props} beamsPerSide={(props.beamsPerSide ?? 3) + 2} className="h-[630px]" />
  return (
    <WarpTunnel {...props} className="grid place-items-center px-6 py-20">
      <div className="w-full max-w-md rounded-card border border-border bg-card p-8 text-center text-card-foreground shadow-[0_30px_90px_-30px_color-mix(in_oklab,var(--primary)_70%,transparent)]">
        <p className="text-sm text-muted-foreground">Harbor 4.2 is out</p>
        <h2 className="mt-3 text-title font-pack-display tracking-display text-balance">Booking pages now load in under a second</h2>
        <p className="mx-auto mt-3 max-w-[38ch] text-sm text-muted-foreground">
          Patients on slow phones reach the calendar faster, and fewer give up before picking a time.
        </p>
        <a
          href="#notes"
          className="mt-6 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Read the release notes
        </a>
      </div>
    </WarpTunnel>
  )
}
