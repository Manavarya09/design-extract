import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { PinnedProductTour, type PinnedProductTourProps } from "../pinned-product-tour"

export default function Demo({ thumb, ...props }: PinnedProductTourProps & { thumb?: boolean }) {
  const mark = React.useRef<HTMLDivElement>(null)
  // On a card the panel starts inside the tour, so the held screen shows at once.
  React.useLayoutEffect(() => {
    const box = mark.current?.closest('[role="region"]')
    if (thumb && box) box.scrollTop = 260
  }, [thumb])

  return (
    <ScrollBox className={thumb ? "h-[630px]" : "h-[36rem]"} label="Tideline product tour; scroll to move through the steps">
      <div ref={mark} />
      <div className="mx-auto max-w-6xl px-5 pt-16 pb-12 sm:px-8">
        <p className="text-sm text-muted-foreground">Tideline for on-call teams</p>
        <p className="mt-3 max-w-[30ch] font-pack-heading text-title tracking-display text-balance">
          Scroll down: the tour holds still and walks through one real incident.
        </p>
      </div>
      <PinnedProductTour {...props} />
      <div className="mx-auto max-w-6xl px-5 pt-12 pb-20 sm:px-8">
        <p className="max-w-[48ch] text-body text-muted-foreground">
          Teams on Tideline close their median incident in 18 minutes, down from 52 in the quarter before they switched.
        </p>
      </div>
    </ScrollBox>
  )
}
