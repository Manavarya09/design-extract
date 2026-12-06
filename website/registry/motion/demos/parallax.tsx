import * as React from "react"

import { Parallax, type ParallaxProps } from "../parallax"
import { PANEL, PLACES, Picture, Scene, usePlayScroll } from "./_house"

export default function Demo({ play, thumb, ...feel }: Partial<ParallaxProps> & { play?: number; thumb?: boolean }) {
  const panel = React.useRef<HTMLDivElement>(null)
  usePlayScroll(play, panel, 3200)
  return (
    <Scene thumb={thumb}>
      <div ref={panel} data-motion-trigger="" role="region" aria-label="Halden journal: the fjord road" tabIndex={0} className={`${PANEL} h-[30rem]`}>
        <article className="px-8 py-10">
          <p className="text-sm text-muted-foreground">Halden journal, no. 08</p>
          <h2 className="mt-3 font-pack-display text-[2.6rem] leading-[1.05] tracking-display">The fjord road, slowly</h2>
          <p className="mt-4 max-w-[30rem] text-sm leading-relaxed text-muted-foreground">Scroll the page. Each picture sits behind its frame and moves a little less than the text around it.</p>
          {PLACES.slice(0, 3).map((place, i) => (
            <section key={place.id} className="mt-10">
              <Parallax {...feel} className="h-72 rounded-card bg-muted">
                <Picture name={place.picture} small={thumb} />
              </Parallax>
              <div className="mt-4 flex items-baseline justify-between gap-6">
                <h3 className="text-base font-medium">{place.name}</h3>
                <p className="text-sm text-muted-foreground tabular-nums">{`0${i + 1} / 03`}</p>
              </div>
              <p className="mt-2 max-w-[30rem] text-sm leading-relaxed text-muted-foreground">{place.note}. We stopped wherever the road gave us room, made coffee on the tailgate, and waited for the light to change.</p>
            </section>
          ))}
        </article>
      </div>
    </Scene>
  )
}
Demo.cycle = 4200
