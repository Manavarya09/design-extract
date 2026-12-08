import * as React from "react"

import { GlowPricing, type GlowPricingProps } from "../glow-pricing"

export default function Demo({ thumb, ...props }: GlowPricingProps & { thumb?: boolean }) {
  if (thumb) {
    // The card: the section drawn wide and scaled down to fit 840 by 630.
    return (
      <div className="h-[630px] w-[840px] overflow-hidden">
        <div className="w-[1200px] origin-top-left scale-[0.7]">
          <GlowPricing {...props} />
        </div>
      </div>
    )
  }
  return <GlowPricing {...props} />
}
