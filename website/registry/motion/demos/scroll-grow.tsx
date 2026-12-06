import * as React from "react"

import { ScrollGrow, type ScrollGrowProps } from "../scroll-grow"
import { PANEL, Picture, Scene, usePlayScroll } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<ScrollGrowProps> & { play?: number; thumb?: boolean }) {
  const panel = React.useRef<HTMLDivElement>(null)
  usePlayScroll(play, panel, 3400)
  return (
    <Scene thumb={thumb}>
      <div ref={panel} data-motion-trigger="" role="region" aria-label="Halden: the workshop" tabIndex={0} className={`${PANEL} h-[30rem]`}>
        <article className="py-12">
          <div className="px-10">
            <p className="text-sm text-muted-foreground">Halden, the workshop</p>
            <h2 className="mt-3 font-pack-display text-[2.8rem] leading-[1.04] tracking-display">Eleven makers, one long table</h2>
            <p className="mt-4 max-w-[28rem] text-sm leading-relaxed text-muted-foreground">Scroll on. The picture below opens from a card to the full width of the page as it reaches the middle of the screen.</p>
            <p className="mt-16 text-sm text-muted-foreground">Bergen, since 2011</p>
          </div>
          <ScrollGrow {...feel} className="mt-6 h-[26rem] bg-muted">
            <Picture name="terrarium" small={thumb} />
          </ScrollGrow>
          <div className="px-10 pt-10">
            <h3 className="font-pack-display text-[1.6rem] leading-[1.15] tracking-display">Made in runs of forty</h3>
            <p className="mt-3 max-w-[28rem] text-sm leading-relaxed text-muted-foreground">Nothing here is made faster than it wants to be. A cup takes nine days from wheel to shelf, and most of that is waiting for it to dry.</p>
            <p className="mt-3 max-w-[28rem] pb-24 text-sm leading-relaxed text-muted-foreground">When a run is gone we make the next one, and tell the people who asked.</p>
          </div>
        </article>
      </div>
    </Scene>
  )
}
Demo.cycle = 4600
