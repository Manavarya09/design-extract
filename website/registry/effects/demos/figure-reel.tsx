import * as React from "react"

import { FigureReel, type FigureReelProps } from "../figure-reel"

export default function Demo(props: FigureReelProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden">
        <div className="w-[25rem] scale-[1.9]">
          <FigureReel {...rest} showText={false} label="How Harbor works" />
        </div>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="w-full max-w-4xl min-w-0">
        <p className="text-sm text-muted-foreground">How Harbor works</p>
        <h2 className="mt-2 text-title font-pack-display tracking-display text-balance">Four steps, one diary</h2>
        <p className="mt-3 mb-8 text-sm text-muted-foreground">Point at a step, or press a bar under the picture.</p>
        <FigureReel {...rest} label="How Harbor works" />
      </div>
    </div>
  )
}
