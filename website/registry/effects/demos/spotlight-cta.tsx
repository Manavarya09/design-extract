import * as React from "react"

import { SpotlightCta, type SpotlightCtaProps } from "../spotlight-cta"

export default function Demo({ thumb, ...props }: SpotlightCtaProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="grid h-[630px] items-center overflow-hidden">
        <SpotlightCta {...props} className="py-10" />
      </div>
    )
  return (
    <div className="grid items-center py-6">
      <SpotlightCta {...props} />
    </div>
  )
}
