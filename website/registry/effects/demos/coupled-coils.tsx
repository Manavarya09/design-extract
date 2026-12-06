import * as React from "react"

import { CoupledCoils, type CoupledCoilsProps } from "../coupled-coils"

export default function Demo({ thumb, ...props }: CoupledCoilsProps & { thumb?: boolean }) {
  if (thumb) return <CoupledCoils {...props} className="h-[630px]" />
  return (
    <div className="grid px-6 py-14">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-sm text-muted-foreground">Harbor Pad, the front-desk tablet</p>
          <h2 className="mt-3 text-title font-pack-heading text-balance">Set it on the stand and it charges</h2>
          <p className="mx-auto mt-4 max-w-[44ch] text-body text-muted-foreground">
            No cable at the desk. Move the pointer sideways to slide the upper coil off-centre and watch the link weaken.
          </p>
        </div>
        <CoupledCoils {...props} className="mt-8 h-[26rem] rounded-card border border-border" />
      </div>
    </div>
  )
}
