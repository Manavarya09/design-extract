import * as React from "react"

import { PinnedChapters, type PinnedChaptersProps } from "../pinned-chapters"
import { GOODS, PANEL, Picture, Scene, usePlayScroll } from "./_house"

const STEPS = [
  { good: GOODS[1], head: "Roasted on Tuesdays", text: "Small batches, a little lighter than most, and sent the next morning so it reaches you inside the week." },
  { good: GOODS[0], head: "A cup that fits the hand", text: "Thrown one at a time and glazed with ash from the same kiln. No two are quite the same height." },
  { good: GOODS[4], head: "Somewhere to write it down", text: "Cloth bound, with paper that takes a fountain pen. It lies flat when open, which is the whole point." },
]

export default function Demo({ play, thumb, ...feel }: Partial<PinnedChaptersProps> & { play?: number; thumb?: boolean }) {
  const panel = React.useRef<HTMLDivElement>(null)
  usePlayScroll(play, panel, 3600)
  return (
    <Scene thumb={thumb}>
      <div ref={panel} data-motion-trigger="" role="region" aria-label="Halden: a slow morning, in three parts" tabIndex={0} className={`${PANEL} h-[30rem] px-8`}>
        <PinnedChapters
          {...feel}
          chapters={STEPS.map((step, i) => ({
            id: step.good.id,
            media: <Picture name={step.good.picture} small />,
            content: (
              <>
                <p className="text-sm text-muted-foreground tabular-nums">{`0${i + 1} / 03`}</p>
                <h3 className="mt-3 font-pack-display text-[1.9rem] leading-[1.1] tracking-display">{step.head}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                <p className="mt-5 border-t border-border pt-3 text-sm tabular-nums">{`${step.good.name}, EUR ${step.good.price}`}</p>
              </>
            ),
          }))}
        />
      </div>
    </Scene>
  )
}
Demo.cycle = 4800
