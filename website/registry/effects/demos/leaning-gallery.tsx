import * as React from "react"

import { LeaningGallery, type LeaningGalleryProps } from "../leaning-gallery"

export default function Demo({ thumb, ...props }: LeaningGalleryProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="grid grid-cols-1 content-center">
        <LeaningGallery {...props} cardWidth={Math.max(props.cardWidth ?? 280, 340)} autoplay />
      </div>
    )
  return (
    <div className="grid grid-cols-1 content-center py-14">
      <div className="px-6 sm:px-10">
        <p className="text-sm text-muted-foreground">Fieldnote Studio</p>
        <h2 className="mt-3 text-display font-pack-display tracking-display text-balance">Selected work</h2>
        <p className="mt-4 max-w-[52ch] text-body text-muted-foreground">
          Drag the row and let go, or flick it. The cards lean with the speed. The arrow keys move one card at a time.
        </p>
      </div>
      <LeaningGallery {...props} className="mt-4" />
    </div>
  )
}
