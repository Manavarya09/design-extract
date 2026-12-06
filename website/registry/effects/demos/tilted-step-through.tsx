import * as React from "react"

import { TiltedStepThrough, type TiltedStepThroughProps } from "../tilted-step-through"

export default function Demo({ thumb, ...props }: TiltedStepThroughProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] w-full place-items-center overflow-hidden px-6">
        <TiltedStepThrough {...props} interval={Math.min(props.interval || 2.6, 2.6)} label="How Harbor works" />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="w-full max-w-5xl">
        <TiltedStepThrough {...props} label="How Harbor works" />
        <p className="mt-10 text-sm text-muted-foreground">
          It moves on by itself. Hover it to hold a step, or use the arrows.
        </p>
      </div>
    </div>
  )
}
