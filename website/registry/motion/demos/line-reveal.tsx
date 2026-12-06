import * as React from "react"

import { LineReveal, type LineRevealProps } from "../line-reveal"
import { LINK_BTN, Scene, useReplay } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<LineRevealProps> & { play?: number; thumb?: boolean }) {
  const [show, replay] = useReplay(play, (feel.exitDuration ?? 500) + 140)
  return (
    <Scene thumb={thumb}>
      <p className="text-sm text-muted-foreground">Halden, autumn collection</p>
      <LineReveal
        {...feel}
        show={show}
        lines={["Objects made slowly,", "for mornings that", "take their time."]}
        className="mt-5 font-pack-display text-[3.5rem] leading-[1.04] tracking-display"
      />
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
        <p className="max-w-[24rem] text-sm text-muted-foreground">Forty pieces from eleven workshops. Each is made in small runs and sent from our shop in Bergen.</p>
        <button type="button" data-motion-trigger="" className={LINK_BTN} onClick={replay}>
          Replay
        </button>
      </div>
    </Scene>
  )
}
Demo.cycle = 4600
