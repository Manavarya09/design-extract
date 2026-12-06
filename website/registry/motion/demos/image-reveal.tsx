import * as React from "react"

import { ImageReveal, type ImageRevealProps } from "../image-reveal"
import { GOODS, LINK_BTN, Picture, Scene, useReplay } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<ImageRevealProps> & { play?: number; thumb?: boolean }) {
  const [show, replay] = useReplay(play, (feel.exitDuration ?? 600) + 60)
  const good = GOODS[0]
  return (
    <Scene thumb={thumb}>
      <div className="grid grid-cols-[1.15fr_1fr] items-end gap-8">
        <ImageReveal {...feel} show={show} className="aspect-[4/5] rounded-card bg-muted">
          <Picture name={good.picture} small={thumb} />
        </ImageReveal>
        <div className="pb-1">
          <p className="text-sm text-muted-foreground tabular-nums">No. 03</p>
          <h2 className="mt-3 font-pack-display text-[2.4rem] leading-[1.05] tracking-display">{good.name}</h2>
          <p className="mt-3 text-sm text-muted-foreground">{good.note}. Each one is a little different, and holds 220ml.</p>
          <p className="mt-6 border-t border-border pt-4 text-sm tabular-nums">{`EUR ${good.price}`}</p>
          <button type="button" data-motion-trigger="" className={`${LINK_BTN} mt-6`} onClick={replay}>
            Replay
          </button>
        </div>
      </div>
    </Scene>
  )
}
Demo.cycle = 5200
