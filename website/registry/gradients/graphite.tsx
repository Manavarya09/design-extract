// designlang gradient: Graphite. Brushed dark steel with one soft sheen across it. Quiet luxury for cards and app chrome.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/graphite (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-graphite {
  --g1: #2a2d33;
  --g2: #16181c;
  --g3: #3a3e46;
  --g-grain: 0.06;
  position: relative;
  isolation: isolate;
  background-color: var(--g1);
  background-image:
    linear-gradient(105deg, transparent 38%, color-mix(in oklch, #ffffff 7%, transparent) 50%, transparent 62%),
    linear-gradient(180deg in oklch, var(--g1), var(--g2) 55%, var(--g3));
}

.dl-gradient-graphite::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 180px;
  opacity: var(--g-grain);
  mix-blend-mode: overlay;
}
`

export type GraphiteGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** How much film grain, 0 to 1. */
  grain?: number
}

export function GraphiteGradient({ colors = ["#2a2d33","#16181c","#3a3e46"], grain = 0.06, className, style, children, ...props }: GraphiteGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--g-grain": grain } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-graphite" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-graphite", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
