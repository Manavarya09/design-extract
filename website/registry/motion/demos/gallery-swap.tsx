import * as React from "react"

import { GallerySwap, type GallerySwapProps } from "../gallery-swap"
import { usePlay } from "../../preview/motion-host"
import { LINK_BTN, PLACES, Picture, Scene } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<GallerySwapProps> & { play?: number; thumb?: boolean }) {
  const [index, setIndex] = React.useState(0)
  const heading = React.useRef(1)
  const step = (by: number) => setIndex((i) => Math.min(Math.max(i + by, 0), PLACES.length - 1))
  // Play walks to the end of the gallery and back again.
  usePlay(play, () =>
    setIndex((i) => {
      if (i + heading.current < 0 || i + heading.current >= PLACES.length) heading.current = -heading.current
      return i + heading.current
    })
  )
  const place = PLACES[index]
  return (
    <Scene thumb={thumb}>
      <GallerySwap {...feel} index={index} slides={PLACES.map((p) => <Picture key={p.id} name={p.picture} small={thumb} />)} className="aspect-[16/9] rounded-card bg-muted" />
      <div className="mt-5 flex items-end justify-between gap-6">
        <div aria-live="polite">
          <p className="text-sm text-muted-foreground tabular-nums">{`0${index + 1} / 0${PLACES.length}`}</p>
          <h2 className="mt-2 font-pack-display text-[2rem] leading-[1.1] tracking-display">{place.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{place.note}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={`${LINK_BTN} aria-disabled:opacity-50`} aria-disabled={index === 0} onClick={() => step(-1)}>
            Previous
          </button>
          <button type="button" data-motion-trigger="" className={`${LINK_BTN} aria-disabled:opacity-50`} aria-disabled={index === PLACES.length - 1} onClick={() => step(1)}>
            Next
          </button>
        </div>
      </div>
    </Scene>
  )
}
Demo.cycle = 2800
