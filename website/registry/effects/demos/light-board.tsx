import * as React from "react"

import { LightBoard, type LightBoardProps } from "../light-board"

export default function Demo(props: LightBoardProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    // Three lines of one sign, each at its own pace.
    return (
      <div className="grid content-center gap-9 bg-card py-10">
        <LightBoard {...rest} text="Harbor clinic" lightSize={15} gap={7} speed={9} pauseOnHover={false} />
        <LightBoard {...rest} lightSize={15} gap={7} speed={14} direction="right" pauseOnHover={false} color={rest.colorTo} colorTo={rest.color} />
        <LightBoard {...rest} text="Room 4 - Dr Okafor" lightSize={15} gap={7} speed={11} pauseOnHover={false} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center py-16 text-center">
      <div className="w-full">
        <div className="px-6">
          <h2 className="text-title font-pack-heading">The waiting room screen</h2>
          <p className="mx-auto mt-3 max-w-[44ch] text-body text-muted-foreground">
            Harbor shows who is next. Hold the pointer over the board to stop it.
          </p>
        </div>
        <div className="mt-10 border-y border-border bg-card py-6">
          <LightBoard {...rest} />
        </div>
      </div>
    </div>
  )
}
