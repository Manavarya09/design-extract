import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { SidewaysGallery, type SidewaysGalleryProps } from "../sideways-gallery"

export default function Demo(props: SidewaysGalleryProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props

  if (thumb) {
    return (
      <ScrollBox className="h-screen" label="Selected work; scroll to move the row sideways">
        <SidewaysGallery {...rest} panelWidth={560} />
      </ScrollBox>
    )
  }

  return (
    <ScrollBox className="h-[36rem]" label="Selected work; scroll to move the row sideways">
      <div className="px-6 pt-14 pb-10 sm:px-10">
        <p className="text-sm text-muted-foreground">Fenwick Lowe, design studio</p>
        <h2 className="mt-3 max-w-[16ch] text-display font-pack-display tracking-display text-balance">
          Five projects from the last two years
        </h2>
        <p className="mt-4 max-w-[46ch] text-body text-muted-foreground">
          Scroll this panel. The row pins and moves sideways until the last project, then the page carries on.
        </p>
      </div>

      <SidewaysGallery {...rest}>
        <p className="text-sm text-muted-foreground">Selected work, 2024 to 2026</p>
      </SidewaysGallery>

      <div className="px-6 pt-10 pb-16 sm:px-10">
        <h3 className="font-pack-heading text-title text-balance">Have a project in mind</h3>
        <p className="mt-3 max-w-[46ch] text-body text-muted-foreground">
          We take on about six a year and book two months ahead.
        </p>
        <a
          href="#contact"
          className="mt-6 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Write to the studio
        </a>
      </div>
    </ScrollBox>
  )
}
