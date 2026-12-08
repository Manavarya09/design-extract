import * as React from "react"

import { TestimonialSpotlight, type TestimonialSpotlightProps } from "../testimonial-spotlight"

export default function Demo({ thumb, ...props }: TestimonialSpotlightProps & { thumb?: boolean }) {
  if (thumb) {
    // The card: the section drawn wide and scaled down to fit 840 by 630.
    return (
      <div className="h-[630px] w-[840px] overflow-hidden">
        <div className="w-[1120px] origin-top-left scale-75">
          <TestimonialSpotlight {...props} />
        </div>
      </div>
    )
  }
  return <TestimonialSpotlight {...props} />
}
