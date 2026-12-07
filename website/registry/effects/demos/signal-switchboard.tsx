import * as React from "react"

import { SignalSwitchboard, type SignalSwitchboardProps } from "../signal-switchboard"

export default function Demo({ thumb, ...props }: SignalSwitchboardProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] place-items-center overflow-hidden px-5">
        <SignalSwitchboard {...props} caption={false} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-5xl">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-sm text-muted-foreground">Harbor connections</p>
          <h2 className="mt-3 text-title font-pack-heading text-balance">Harbor keeps the tools you already use in step</h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-body text-muted-foreground">
            Point at a tool, or tab to it, to see what it sends in and what comes back. Press one to keep it lit.
          </p>
        </div>
        <SignalSwitchboard {...props} className="mt-12" />
      </div>
    </div>
  )
}
