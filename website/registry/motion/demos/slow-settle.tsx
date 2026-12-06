import * as React from "react"

import { SlowSettle, type SlowSettleProps } from "../slow-settle"
import { LINK_BTN, PLACES, Picture, Scene, useReplay } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<SlowSettleProps> & { play?: number; thumb?: boolean }) {
  const [show, replay] = useReplay(play, (feel.exitDuration ?? 400) + 60)
  const place = PLACES[0]
  return (
    <Scene thumb={thumb}>
      <SlowSettle {...feel} show={show} className="aspect-[16/9] rounded-card bg-muted">
        <Picture name={place.picture} small={thumb} />
      </SlowSettle>
      <div className="mt-5 flex items-end justify-between gap-6">
        <div>
          <p className="text-sm text-muted-foreground">Halden journal, no. 08</p>
          <h2 className="mt-2 font-pack-display text-[2.2rem] leading-[1.08] tracking-display">{place.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{place.note}</p>
        </div>
        <button type="button" data-motion-trigger="" className={LINK_BTN} onClick={replay}>
          Replay
        </button>
      </div>
    </Scene>
  )
}
Demo.cycle = 5600
