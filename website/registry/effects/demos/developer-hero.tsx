import * as React from "react"

import { DeveloperHero, type DeveloperHeroProps } from "../developer-hero"

export default function Demo({ thumb, ...props }: DeveloperHeroProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="grid h-[630px] items-start overflow-hidden">
        <DeveloperHero {...props} className="py-8 sm:py-8" />
      </div>
    )
  return <DeveloperHero {...props} />
}
