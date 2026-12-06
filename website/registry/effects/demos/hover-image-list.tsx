import * as React from "react"

import { HoverImageList, type HoverImageListProps } from "../hover-image-list"

const work = [
  { title: "Saltmarsh Ferry", meta: "Identity, 2026", href: "#saltmarsh-ferry" },
  { title: "Orchard Radio", meta: "Website, 2025", href: "#orchard-radio" },
  { title: "Field Notes Press", meta: "Editorial, 2025", href: "#field-notes-press" },
  { title: "Lantern Hotel", meta: "Signage, 2024", href: "#lantern-hotel" },
  { title: "Tidewater Bank", meta: "Product, 2024", href: "#tidewater-bank" },
]

export default function Demo(props: HoverImageListProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props

  if (thumb) {
    return (
      <div className="grid h-screen place-items-center overflow-hidden px-10">
        <HoverImageList {...rest} items={work} imageSize={300} autoplay className="w-full" />
      </div>
    )
  }

  return (
    <div className="px-6 py-14 sm:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pb-8">
          <div>
            <p className="text-sm text-muted-foreground">Fenwick Lowe, design studio</p>
            <h2 className="mt-2 font-pack-heading text-title">Selected work</h2>
          </div>
          <p className="max-w-[40ch] text-sm text-muted-foreground">
            Point at a project to see it, or move through the list with the Tab key.
          </p>
        </div>
        <HoverImageList {...rest} items={work} autoplay />
      </div>
    </div>
  )
}
