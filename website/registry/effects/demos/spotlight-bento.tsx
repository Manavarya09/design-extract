import * as React from "react"

import { SpotlightBento, type SpotlightBentoProps } from "../spotlight-bento"

export default function Demo({ thumb, ...props }: SpotlightBentoProps & { thumb?: boolean }) {
  return <SpotlightBento {...props} className={thumb ? "py-12 sm:py-14" : undefined} />
}
