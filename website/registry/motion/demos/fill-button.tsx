import * as React from "react"

import { FillButton, type FillButtonProps } from "../fill-button"
import { usePlay } from "../../preview/motion-host"
import { GOODS, Picture, Scene } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<FillButtonProps> & { play?: number; thumb?: boolean }) {
  const [count, setCount] = React.useState(0)
  // Play shows it without a pointer: the button is held filled, then let go.
  const [held, setHeld] = React.useState(false)
  usePlay(play, () => setHeld((h) => !h))
  const good = GOODS[3]
  return (
    <Scene thumb={thumb}>
      <div className="grid grid-cols-[1fr_1.1fr] items-center gap-8">
        <div className="aspect-square overflow-hidden rounded-card bg-muted">
          <Picture name={good.picture} small={thumb} />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Made to order, six weeks</p>
          <h2 className="mt-3 font-pack-display text-[2.4rem] leading-[1.05] tracking-display">{good.name}</h2>
          <p className="mt-3 text-sm text-muted-foreground">{`${good.note}. EUR ${good.price}.`}</p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <span
              data-motion-trigger=""
              data-held={held ? "" : undefined}
              className="inline-flex data-held:[&_[data-motion-track]]:[clip-path:circle(160%_at_50%_150%)] data-held:[&_[data-motion-track]]:duration-[700ms] data-held:[&_[data-motion-track]]:ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:data-held:[&_[data-motion-track]]:opacity-100"
            >
              <FillButton {...feel} onClick={() => setCount((n) => n + 1)}>
                Add to bag
              </FillButton>
            </span>
            <p aria-live="polite" className="text-sm text-muted-foreground tabular-nums">
              {count ? `${count} in your bag` : "Point at the button, or reach it with Tab"}
            </p>
          </div>
        </div>
      </div>
    </Scene>
  )
}
Demo.cycle = 1800
