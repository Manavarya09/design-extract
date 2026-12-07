import * as React from "react"

import { WaterRings, type WaterRingsProps } from "../water-rings"

export default function Demo(props: WaterRingsProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) return <WaterRings {...rest} className="size-full" />
  return (
    <WaterRings {...rest} className="grid items-end px-6 py-14 sm:px-12">
      <div className="max-w-md">
        <h2 className="text-title font-pack-heading tracking-display text-balance">
          Be first in line when a slot opens
        </h2>
        <p className="mt-3 max-w-[42ch] text-body text-muted-foreground">
          Join the waiting list and Harbor texts you the moment someone cancels. Click anywhere to
          drop a ring.
        </p>
        <form className="mt-6 flex flex-col gap-3 sm:flex-row" action="#waiting-list">
          <label className="sr-only" htmlFor="fx-water-rings-phone">
            Mobile number
          </label>
          <input
            id="fx-water-rings-phone"
            type="tel"
            name="phone"
            placeholder="Mobile number"
            autoComplete="off"
            className="h-11 w-full min-w-0 shrink-0 rounded-button sm:w-auto sm:flex-1 border border-input bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Join the list
          </button>
        </form>
      </div>
    </WaterRings>
  )
}
