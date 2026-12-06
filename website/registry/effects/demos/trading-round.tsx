// Written for this library by the designlang author; no third-party code.
import * as React from "react"

import { TradingRound, type TradingRoundProps } from "../trading-round"

export default function Demo({ thumb, ...props }: TradingRoundProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] place-items-center overflow-hidden px-5">
        <div className="w-full max-w-[52rem]" style={{ zoom: 0.92 }}>
          <TradingRound {...props} autoStart />
        </div>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-4 py-12 sm:px-6 sm:py-16">
      <div className="w-full max-w-5xl">
        <div className="max-w-xl">
          <p className="text-sm text-muted-foreground">Practice round</p>
          <h2 className="mt-3 text-title font-pack-heading text-balance">Try a round before you sign up</h2>
          <p className="mt-4 max-w-[52ch] text-body text-muted-foreground">
            Nothing here is real: the money, the four companies and every story are made up. Read the feed, decide what to believe, and see where you finish.
          </p>
        </div>
        <TradingRound {...props} className="mt-10" />
        <p className="mt-5 text-sm text-muted-foreground">
          Every button works from the keyboard. The clock stops while this is off screen or the tab is in the background.
        </p>
      </div>
    </div>
  )
}
