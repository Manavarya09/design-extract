import * as React from "react"

import { PerspectiveMarquee, type PerspectiveMarqueeProps } from "../perspective-marquee"

export default function Demo({ thumb, ...props }: PerspectiveMarqueeProps & { thumb?: boolean }) {
  if (thumb) {
    // The card: the rows alone, large, filling 840 by 630.
    return (
      <div className="grid h-[630px] w-[840px] place-items-center overflow-hidden">
        <div className="w-[1050px] origin-center scale-[0.8]">
          <PerspectiveMarquee {...props} note="" />
        </div>
      </div>
    )
  }
  return <PerspectiveMarquee {...props} />
}
