import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { ShuffleGallery, type ShuffleGalleryProps } from "../shuffle-gallery"

// Twelve clinics, each shown by a photograph of where it is.
const CLINICS: [string, string, string, number][] = [
  // name, setting, photograph, ratio
  ["Tidewater Dental", "On the coast", "blue-bay", 1.25],
  ["Northgate Physio", "In the hills", "cloud-peak", 1],
  ["Bell and Hart Eyecare", "In town", "skyline", 0.8],
  ["Elm Street Family Clinic", "In town", "white-town", 1.35],
  ["Riverside Paediatrics", "In the hills", "mountain-lake", 0.9],
  ["Cliff Road Surgery", "On the coast", "sea-cliff", 1.1],
  ["Bridge Street Dental", "In town", "red-bridge", 0.85],
  ["Pinewood Practice", "In the hills", "snow-pines", 1.3],
  ["Quayside Night Clinic", "In town", "bridge-night", 1],
  ["Breakwater Physio", "On the coast", "surf-rocks", 0.95],
  ["Goldcrest Health", "In the hills", "golden-hills", 1.2],
  ["Firth View Medical", "On the coast", "forest-coast", 0.8],
]

function tiles(big: boolean) {
  return CLINICS.map(([name, category, picture, ratio]) => ({
    id: name,
    category,
    ratio,
    content: (
      <figure className="relative size-full overflow-hidden rounded-card border border-input bg-card shadow-[0_18px_40px_-24px_color-mix(in_oklab,var(--primary)_80%,transparent)]">
        <img src={photo(picture, true)} alt={photoAlt(picture)} className="absolute inset-0 size-full object-cover" loading="lazy" decoding="async" draggable={false} />
        <figcaption className={big ? "absolute bottom-2.5 left-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-button bg-background px-2.5 py-1.5 text-sm font-medium text-foreground" : "absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-button bg-background px-2 py-1 text-xs font-medium text-foreground"}>
          {name}
        </figcaption>
      </figure>
    ),
  }))
}

export default function Demo({ thumb, ...props }: ShuffleGalleryProps & { thumb?: boolean }) {
  const items = React.useMemo(() => tiles(Boolean(thumb)), [thumb])
  if (thumb) {
    return (
      <div className="grid h-[630px] content-center overflow-hidden px-7">
        <ShuffleGallery {...props} items={items.slice(0, 8)} autoplay controls={false} columns={4} gap={14} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-4xl min-w-0">
        <h2 className="text-title font-pack-heading text-balance">Clinics that run on Harbor</h2>
        <p className="mt-3 max-w-[52ch] text-body text-muted-foreground">
          Twelve clinics, each with its own calendar. Pick a setting or press Shuffle and watch the tiles find their places.
        </p>
        <ShuffleGallery filterLabel="Show clinics" {...props} items={items} className="mt-8" />
      </div>
    </div>
  )
}
