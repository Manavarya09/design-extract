import * as React from "react"

import { LiftingTiles, type LiftingTilesProps } from "../lifting-tiles"

export default function Demo(props: LiftingTilesProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb)
    return (
      <div className="grid place-items-center">
        <LiftingTiles {...rest} size={(rest.size ?? 108) * 1.75} labels={false} className="h-[28rem] w-full py-0" />
      </div>
    )
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-md rounded-card border border-border bg-card/60 p-6">
        <LiftingTiles {...rest} className="h-64 py-0" />
        <h2 className="mt-6 text-title font-pack-display tracking-display">One flow, three steps</h2>
        <p className="mt-2 text-body text-muted-foreground">
          Harbor takes the booking, sends the reminder and fills a cancelled slot from the waiting
          list, in that order, without anyone at the desk stepping in.
        </p>
      </div>
    </div>
  )
}
