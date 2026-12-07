import * as React from "react"

import { SmoothScroll, type SmoothScrollProps } from "../smooth-scroll"
import { usePlay } from "../../preview/motion-host"
import { GOODS, Picture, Scene } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<SmoothScrollProps> & { play?: number; thumb?: boolean }) {
  const panel = React.useRef<HTMLDivElement>(null)
  const down = React.useRef(false)
  // Play turns the wheel for you: four notches down, and the next time four back up.
  usePlay(play, () => {
    const el = panel.current
    if (!el) return
    down.current = !down.current
    for (let i = 0; i < 4; i++) el.dispatchEvent(new WheelEvent("wheel", { deltaY: down.current ? 120 : -120, bubbles: true, cancelable: true }))
  })
  return (
    <Scene thumb={thumb}>
      <div data-motion-trigger="" className="overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <SmoothScroll {...feel} scrollRef={panel} label="Halden: the shop" className="h-[30rem]">
          <div className="px-8 py-10">
            <p className="text-sm text-muted-foreground">Halden, the shop</p>
            <h2 className="mt-3 font-pack-display text-[2.6rem] leading-[1.05] tracking-display">Turn the wheel, and it glides</h2>
            <p className="mt-4 max-w-[30rem] text-sm leading-relaxed text-muted-foreground">Scroll this list with a mouse wheel. Each notch sets where the page is heading; it eases there and lands softly. Touch, the keyboard and the scrollbar are left alone.</p>
            <ul className="mt-8">
              {GOODS.map((good, i) => (
                <li key={good.id} className="flex items-center gap-5 border-t border-border py-5">
                  <span className="w-8 text-sm text-muted-foreground tabular-nums">{`0${i + 1}`}</span>
                  <span className="size-20 shrink-0 overflow-hidden rounded-card bg-muted">
                    <Picture name={good.picture} small />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-pack-display text-[1.4rem] leading-[1.15] tracking-display">{good.name}</span>
                    <span className="mt-1 block truncate text-sm text-muted-foreground">{good.note}</span>
                  </span>
                  <span className="text-sm tabular-nums">{`EUR ${good.price}`}</span>
                </li>
              ))}
            </ul>
          </div>
        </SmoothScroll>
      </div>
    </Scene>
  )
}
Demo.cycle = 3400
