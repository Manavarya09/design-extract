import * as React from "react"

import { WorkedAnswerBoard, type WorkedAnswerBoardProps } from "../worked-answer-board"

export default function Demo({ thumb, ...props }: WorkedAnswerBoardProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] place-items-center overflow-hidden bg-[radial-gradient(60%_55%_at_50%_50%,color-mix(in_oklab,var(--primary)_22%,transparent),transparent)] px-10">
        <WorkedAnswerBoard {...props} size={(props.size ?? 1) * 1.5} speed={(props.speed ?? 1) * 1.5} hold={Math.min(props.hold ?? 2.4, 1.6)} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-3xl text-center">
        <p className="text-sm text-muted-foreground">Harbor reminders, worked through</p>
        <h2 className="mt-3 text-title font-pack-heading text-balance">What a missed visit costs a clinic</h2>
        <WorkedAnswerBoard {...props} className="mt-12" />
      </div>
    </div>
  )
}
