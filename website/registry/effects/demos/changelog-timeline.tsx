import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { ChangelogTimeline, type ChangelogTimelineProps } from "../changelog-timeline"

export default function Demo({ thumb, ...props }: ChangelogTimelineProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <ScrollBox className="h-[630px] [scrollbar-width:none]" label="Tideline changelog; the line fills as it scrolls">
        <ChangelogTimeline {...props} className="pb-48" />
      </ScrollBox>
    )
  return (
    <ScrollBox className="h-[38rem]" label="Tideline changelog; scroll this panel to draw the line down the releases">
      <ChangelogTimeline {...props} className="pb-56" />
    </ScrollBox>
  )
}
