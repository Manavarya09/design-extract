import * as React from "react"

import { RollLink, type RollLinkProps } from "../roll-link"
import { usePlay } from "../../preview/motion-host"
import { Scene } from "./_house"

const LINKS = ["Shop", "Journal", "Stockists", "About"]

export default function Demo({ play, thumb, ...feel }: Partial<RollLinkProps> & { play?: number; thumb?: boolean }) {
  // Play shows it without a pointer: the links are rolled in turn.
  const [shown, setShown] = React.useState(-1)
  usePlay(play, () => setShown((n) => (n + 1 >= LINKS.length ? -1 : n + 1)))
  return (
    <Scene thumb={thumb}>
      <p className="text-sm text-muted-foreground">Halden</p>
      <nav aria-label="Halden" className="mt-4 border-t border-border">
        <ul>
          {LINKS.map((label, i) => (
            <li key={label} className="flex items-baseline justify-between gap-6 border-b border-border py-4">
              <span data-motion-trigger={i === 0 ? "" : undefined} data-rolled={shown === i ? "" : undefined} className="font-pack-display text-[3rem] leading-[1.15] tracking-display data-rolled:[&_[data-motion-track]]:-translate-y-[1.35em] data-rolled:[&_span[style]]:-translate-y-[1.35em] motion-reduce:data-rolled:[&_span[style]]:translate-y-0">
                <RollLink {...feel} href={`#${label.toLowerCase()}`}>
                  {label}
                </RollLink>
              </span>
              <span className="text-sm text-muted-foreground tabular-nums">{`0${i + 1}`}</span>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-5 text-sm text-muted-foreground">Point at a link, or reach it with Tab. Move away mid-roll and it turns back.</p>
    </Scene>
  )
}
Demo.cycle = 1700
