import * as React from "react"

import { photo } from "../../preview/photos"
import { LeaningGallery, type LeaningGalleryItem, type LeaningGalleryProps } from "../leaning-gallery"

// The studio's projects, each with its photograph. The name is under the
// picture already, so the photograph itself is decoration.
// The last entry is where the crop sits across the photograph, when its subject is off centre.
const WORK: [string, string, string, string?][] = [
  ["Saltmarsh Library", "Norfolk, 2025", "open-book"],
  ["Orbit Coffee", "Leeds, 2024", "coffee-cup"],
  ["Hollin Ridge", "Cumbria, 2024", "mountain-ridge"],
  ["Night Ferry", "Oban, 2023", "red-boat", "4% 50%"],
  ["Pale Fire Records", "Glasgow, 2023", "turntable"],
  ["Stack House", "Sheffield, 2022", "station"],
  ["Low Sun Bakery", "Margate, 2022", "sunset-street"],
  ["Ribbon Works", "Derby, 2021", "arches"],
]

const work = (small: boolean): LeaningGalleryItem[] =>
  WORK.map(([title, note, name, at]) => ({
    title,
    note,
    picture: <img src={photo(name, small)} alt="" className="size-full object-cover" style={at ? { objectPosition: at } : undefined} loading="lazy" decoding="async" draggable={false} />,
  }))

export default function Demo({ thumb, ...props }: LeaningGalleryProps & { thumb?: boolean }) {
  const items = React.useMemo(() => work(Boolean(thumb)), [thumb])
  if (thumb)
    return (
      <div className="grid grid-cols-1 content-center">
        <LeaningGallery {...props} items={items} cardWidth={Math.max(props.cardWidth ?? 280, 340)} autoplay />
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
      <LeaningGallery {...props} items={items} className="mt-4" />
    </div>
  )
}
