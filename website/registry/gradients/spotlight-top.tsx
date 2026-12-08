// designlang gradient: Top spotlight. A cool cone of light from above the page, for a product shot or a headline to stand in.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/spotlight-top (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-spotlight-top {
  --g1: #e8fbff;
  --g2: #5cc8ff;
  --gb: #08090b;
  --g-grain: 0.06;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(ellipse 32% 60% at 50% -6%, color-mix(in oklch, var(--g1) 60%, transparent), transparent 70%),
    radial-gradient(ellipse 70% 85% at 50% -12%, color-mix(in oklch, var(--g2) 32%, transparent), transparent 70%);
}

.dl-gradient-spotlight-top::after {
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

export type SpotlightTopGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (2). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
}

export function SpotlightTopGradient({ colors = ["#e8fbff","#5cc8ff"], base = "#08090b", grain = 0.06, className, style, children, ...props }: SpotlightTopGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-spotlight-top" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-spotlight-top", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
