import * as React from "react"

import { MetricsBand, type MetricsBandProps } from "../metrics-band"

export default function Demo({ thumb, ...props }: MetricsBandProps & { thumb?: boolean }) {
  if (thumb) {
    // The card: the band drawn wide and scaled down to fit 840 by 630.
    return (
      <div className="grid h-[630px] w-[840px] place-items-center overflow-hidden">
        <div className="w-[1120px] origin-center scale-75">
          <MetricsBand {...props} />
        </div>
      </div>
    )
  }
  return (
    <div className="py-10 sm:py-16">
      <MetricsBand {...props} />
    </div>
  )
}
