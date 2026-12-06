import * as React from "react"

import { DividingLine, type DividingLineProps } from "../dividing-line"

export default function Demo({ thumb, ...props }: DividingLineProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden py-8">
        <DividingLine {...props} cardHeight={400} cardWidth={Math.max(props.cardWidth ?? 300, 330)} pauseOnHover={false} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center overflow-hidden py-16">
      <div className="w-full min-w-0">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <h2 className="text-display font-pack-display tracking-display text-balance">One week, seen two ways</h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-body text-muted-foreground">
            Left of the line, the week as the front desk felt it. Right of it, what Harbor counted. Drag the row, or
            leave it to run.
          </p>
        </div>
        <DividingLine {...props} className="mt-10" />
      </div>
    </div>
  )
}
