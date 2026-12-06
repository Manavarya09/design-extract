import * as React from "react"

import { FlapBoard, type FlapBoardProps } from "../flap-board"

// The housing the tiles sit in: a panel with a lit edge.
function Housing({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-card border border-border bg-background ${className}`}
      style={{
        boxShadow:
          "0 0 0 1px color-mix(in oklab, var(--primary) 35%, transparent), 0 1.5em 5em -1em color-mix(in oklab, var(--primary) 55%, transparent), inset 0 1px 0 color-mix(in oklab, var(--foreground) 12%, transparent)",
      }}
    >
      {children}
    </div>
  )
}

export default function Demo(props: FlapBoardProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden p-6">
        <Housing className="w-full p-5">
          <FlapBoard {...rest} text="DR OKAFOR 09:40 ROOM 3|DR MEHTA 10:15 ROOM 1|NEXT FREE 14:30 TODAY" columns={9} size={84} hold={1.6} />
        </Housing>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-4 py-16 text-center sm:px-6">
      <div className="w-full max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor waiting room screen</p>
        <h2 className="mt-3 text-title font-pack-heading text-balance">The room knows who is next</h2>
        <Housing className="mx-auto mt-8 w-full max-w-[43rem] p-3 sm:p-5">
          <FlapBoard {...rest} />
        </Housing>
        <p className="mx-auto mt-8 max-w-[44ch] text-body text-muted-foreground">
          The board changes when the front desk calls the next patient. Nobody has to shout a name.
        </p>
      </div>
    </div>
  )
}
