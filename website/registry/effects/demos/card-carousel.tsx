import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { CardCarousel, type CardCarouselProps } from "../card-carousel"

// Walks for a weekend: name, length, photograph. The Cards control takes as
// many as it asks for, from the top.
const WALKS: [string, string, string][] = [
  ["Ledge above the fjord", "9 km", "fjord"],
  ["Behind the falls", "4 km", "waterfall"],
  ["Dune crest", "6 km", "dune"],
  ["Mirror lake loop", "7 km", "misty-lake"],
  ["Boathouse dock", "3 km", "lake-dock"],
  ["Green water paddle", "5 km", "canoe"],
  ["Fog hollow", "8 km", "fog-forest"],
  ["Old branch line", "11 km", "forest-rails"],
  ["Boulder gorge", "6 km", "rock-falls"],
  ["Cloud forest climb", "12 km", "cloud-forest"],
  ["North summit", "14 km", "peak-in-cloud"],
  ["Evening meadow", "4 km", "sunset-field"],
  ["Glacier lake", "10 km", "mountain-lake"],
  ["Golden ridge", "9 km", "golden-hills"],
  ["Headland path", "7 km", "sea-cliff"],
  ["Driftwood bay", "5 km", "blue-bay"],
  ["Lookout rock", "8 km", "cloud-peak"],
  ["Snow pines", "6 km", "snow-pines"],
]

// One card: the photograph, then its name and length on the card's own surface. Sizes are in em, which the ring sets from the card width.
const cards = (count: number) =>
  WALKS.slice(0, Math.max(3, Math.min(Math.round(count), WALKS.length))).map(([name, length, picture]) => (
    <figure key={picture} className="m-0 flex size-full flex-col overflow-hidden rounded-card border border-border bg-card text-left text-card-foreground">
      <div className="relative min-h-0 flex-1">
        <img src={photo(picture, true)} alt={photoAlt(picture)} className="absolute inset-0 size-full object-cover" loading="lazy" decoding="async" draggable={false} />
      </div>
      <figcaption className="bg-card px-[8%] py-[7%]">
        <span className="block truncate text-[1.05em] leading-tight font-medium">{name}</span>
        <span className="mt-[0.35em] block text-[0.9em] leading-none text-muted-foreground tabular-nums">{length}</span>
      </figcaption>
    </figure>
  ))

export default function Demo(props: CardCarouselProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  const items = React.useMemo(() => cards(rest.count ?? 12), [rest.count])
  if (thumb) {
    return (
      <div className="grid place-items-center">
        <CardCarousel {...rest} items={items} controls={false} cardWidth={240} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center py-12 text-center">
      <div className="w-full">
        <div className="px-6">
          <h2 className="text-title font-pack-heading">Walks for this weekend</h2>
          <p className="mx-auto mt-3 max-w-[44ch] text-body text-muted-foreground">
            Every route within an hour of town. Drag the ring to turn it, flick it, or use the two buttons.
          </p>
        </div>
        <CardCarousel {...rest} items={items} className="mt-2" />
      </div>
    </div>
  )
}
