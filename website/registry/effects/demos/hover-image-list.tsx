import * as React from "react"

import { photo } from "../../preview/photos"
import { HoverImageList, type HoverImageListProps } from "../hover-image-list"

const projects = [
  { title: "Saltmarsh Ferry", meta: "Identity, 2026", href: "#saltmarsh-ferry", picture: "red-boat" },
  { title: "Orchard Radio", meta: "Website, 2025", href: "#orchard-radio", picture: "turntable" },
  { title: "Field Notes Press", meta: "Editorial, 2025", href: "#field-notes-press", picture: "open-book" },
  { title: "Lantern Hotel", meta: "Signage, 2024", href: "#lantern-hotel", picture: "sunset-street" },
  { title: "Tidewater Bank", meta: "Product, 2024", href: "#tidewater-bank", picture: "pier" },
]

// The rows with their photographs. The titles beside them already name each
// project, so the pictures carry no alt text.
const rows = (small: boolean) =>
  projects.map(({ picture, ...row }) => ({
    ...row,
    image: <img src={photo(picture, small)} alt="" className="size-full object-cover" loading="lazy" decoding="async" draggable={false} />,
  }))

export default function Demo(props: HoverImageListProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props

  if (thumb) {
    return (
      <div className="grid h-screen place-items-center overflow-hidden px-10">
        <HoverImageList {...rest} items={rows(true)} imageSize={300} autoplay className="w-full" />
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
        <HoverImageList {...rest} items={rows(false)} autoplay />
      </div>
    </div>
  )
}
