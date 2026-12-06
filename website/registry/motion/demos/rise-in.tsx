import * as React from "react"

import { RiseIn, type RiseInProps } from "../rise-in"
import { GOODS, LINK_BTN, Picture, Scene, useReplay } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<RiseInProps> & { play?: number; thumb?: boolean }) {
  const [show, replay] = useReplay(play, (feel.exitDuration ?? 350) + 80)
  return (
    <Scene thumb={thumb}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Halden, new this week</p>
          <h2 className="mt-2 font-pack-display text-[2rem] leading-[1.1] tracking-display">Three for the table</h2>
        </div>
        <button type="button" data-motion-trigger="" className={LINK_BTN} onClick={replay}>
          Replay
        </button>
      </div>
      <RiseIn {...feel} show={show} className="mt-7 grid grid-cols-3 gap-4">
        {GOODS.slice(0, 3).map((good) => (
          <article key={good.id}>
            <div className="aspect-[4/5] overflow-hidden rounded-card bg-muted">
              <Picture name={good.picture} small />
            </div>
            <p className="mt-3 flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">{good.name}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">{`EUR ${good.price}`}</span>
            </p>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">{good.note}</p>
          </article>
        ))}
      </RiseIn>
    </Scene>
  )
}
Demo.cycle = 4400
