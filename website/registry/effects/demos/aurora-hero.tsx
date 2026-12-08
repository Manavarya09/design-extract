import * as React from "react"

import { AuroraHero, type AuroraHeroProps } from "../aurora-hero"

export default function Demo({ thumb, ...props }: AuroraHeroProps & { thumb?: boolean }) {
  return <AuroraHero {...props} className={thumb ? "min-h-full" : undefined} />
}
