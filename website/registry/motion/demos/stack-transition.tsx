import * as React from "react"

import { StackTransition, type StackTransitionProps } from "../stack-transition"
import { usePlay } from "../../preview/motion-host"
import { GOODS, LINK_BTN, Picture, Scene } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<StackTransitionProps> & { play?: number; thumb?: boolean }) {
  const [picked, setPicked] = React.useState<string | null>(null)
  const shown = React.useRef(GOODS[0])
  const good = GOODS.find((g) => g.id === picked)
  if (good) shown.current = good
  usePlay(play, () => setPicked((p) => (p ? null : GOODS[0].id)))
  // The control a person pressed leaves with its view, so focus is carried to
  // the new view's first control. Playing it from outside moves no focus.
  const frame = React.useRef<HTMLDivElement>(null)
  const byHand = React.useRef(false)
  const go = (id: string | null) => {
    byHand.current = true
    setPicked(id)
  }
  React.useEffect(() => {
    if (!byHand.current) return
    byHand.current = false
    frame.current?.querySelector<HTMLElement>("[data-motion-track] button")?.focus({ preventScroll: true })
  }, [picked])
  return (
    <Scene thumb={thumb}>
      <div ref={frame} data-motion-trigger="">
      <StackTransition {...feel} view={picked ? "piece" : "shop"} direction={picked ? "forward" : "back"} className="h-[30rem] rounded-card border border-border bg-background text-card-foreground">
        {picked ? (
          <div className="grid h-full grid-cols-2">
            <div className="overflow-hidden bg-muted">
              <Picture name={shown.current.picture} small={thumb} />
            </div>
            <div className="flex flex-col p-8">
              <button type="button" className={`${LINK_BTN} self-start`} onClick={() => go(null)}>
                Back to the shop
              </button>
              <div className="mt-auto">
                <p className="text-sm text-muted-foreground">{shown.current.note}</p>
                <h2 className="mt-2 font-pack-display text-[2.4rem] leading-[1.05] tracking-display">{shown.current.name}</h2>
                <p className="mt-4 border-t border-border pt-4 text-sm tabular-nums">{`EUR ${shown.current.price}`}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col p-8">
            <p className="text-sm text-muted-foreground">Halden, the shop</p>
            <h2 className="mt-2 font-pack-display text-[2.2rem] leading-[1.08] tracking-display">Choose a piece</h2>
            <ul className="mt-auto">
              {GOODS.slice(0, 4).map((g, i) => (
                <li key={g.id} className="border-t border-border">
                  <button
                    type="button"
                    onClick={() => go(g.id)}
                    className="flex w-full cursor-pointer items-center gap-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="size-12 shrink-0 overflow-hidden rounded-card bg-muted">
                      <Picture name={g.picture} small />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-base font-medium">{g.name}</span>
                    <span className="text-sm text-muted-foreground tabular-nums">{`EUR ${g.price}`}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </StackTransition>
      </div>
    </Scene>
  )
}
Demo.cycle = 2600
