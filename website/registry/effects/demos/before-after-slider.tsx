import * as React from "react"

import { BeforeAfterSlider, type BeforeAfterSliderProps } from "../before-after-slider"

export default function Demo({ thumb, ...props }: BeforeAfterSliderProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="h-[630px] overflow-hidden">
        <BeforeAfterSlider {...props} className="py-6 sm:py-6" frameClassName="mt-6 h-[27.5rem] sm:mt-6 sm:h-[27.5rem]" />
      </div>
    )
  return <BeforeAfterSlider {...props} />
}
