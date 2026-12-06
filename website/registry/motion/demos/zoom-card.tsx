import * as React from "react"

import { ZoomCard, type ZoomCardProps } from "../zoom-card"
import { usePlay } from "../../preview/motion-host"
import { GOODS, Picture, Scene } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<ZoomCardProps> & { play?: number; thumb?: boolean }) {
  // Play shows it without a pointer: each card in turn is held as if pointed at.
  const [held, setHeld] = React.useState(-1)
  usePlay(play, () => setHeld((n) => (n + 1 >= 3 ? -1 : n + 1)))
  return (
    <Scene thumb={thumb}>
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-pack-display text-[2rem] leading-[1.1] tracking-display">For the table</h2>
        <p className="text-sm text-muted-foreground">Point at a card, or reach it with Tab</p>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-4">
        {GOODS.slice(0, 3).map((good, i) => (
          <div key={good.id} data-motion-trigger={i === 0 ? "" : undefined} data-held={held === i ? "" : undefined} className="data-held:[&_[data-motion-track]]:scale-[1.08] data-held:[&_[data-motion-track]]:duration-[1400ms] motion-reduce:data-held:[&_[data-motion-track]]:scale-100">
            <ZoomCard {...feel} href={`#${good.id}`} title={good.name} note={`EUR ${good.price}`} media={<Picture name={good.picture} small />} />
          </div>
        ))}
      </div>
    </Scene>
  )
}
Demo.cycle = 2200
