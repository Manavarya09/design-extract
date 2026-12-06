import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { photo } from "../../preview/photos"
import { SidewaysGallery, type SidewaysGalleryProps } from "../sideways-gallery"

const projects = [
  { title: "Saltmarsh Ferry", caption: "A timetable people can read from the quay", picture: "lake-dock" },
  { title: "Orchard Radio", caption: "A station site that starts playing in one tap", picture: "grapes" },
  { title: "Field Notes Press", caption: "Forty pocket guides, one grid", picture: "typewriter" },
  { title: "Lantern Hotel", caption: "Signs for a building with nine staircases", picture: "arches" },
  { title: "Tidewater Bank", caption: "Opening an account in four screens", picture: "skyline" },
]

// The panels with their photographs. Each title names its project, so the
// pictures carry no alt text. A wash of the page colour at the foot keeps the
// panel number readable on any photograph.
const panels = () =>
  projects.map(({ picture, ...panel }) => ({
    ...panel,
    image: (
      <div className="relative">
        <img src={photo(picture)} alt="" className="size-full object-cover" loading="lazy" decoding="async" draggable={false} />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, color-mix(in oklab, var(--background) 82%, transparent), transparent 46%)" }}
        />
      </div>
    ),
  }))

export default function Demo(props: SidewaysGalleryProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props

  if (thumb) {
    return (
      <ScrollBox className="h-screen" label="Selected work; scroll to move the row sideways">
        <SidewaysGallery {...rest} panels={panels()} panelWidth={560} />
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

      <SidewaysGallery {...rest} panels={panels()}>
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
