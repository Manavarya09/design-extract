// designlang gradient: Horizon glow. A sunrise on the bottom edge: a bright core, amber spreading into coral, then night.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/horizon-glow (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-horizon-glow {
  --g1: #ffb35c;
  --g2: #ff5f6d;
  --g3: #fff1d6;
  --gb: #050506;
  --g-grain: 0.08;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(ellipse 55% 20% at 50% 100%, var(--g3), transparent 70%),
    radial-gradient(ellipse 95% 60% at 50% 100% in oklch, var(--g1), color-mix(in oklch, var(--g2) 70%, transparent) 35%, transparent 72%);
}

.dl-gradient-horizon-glow::after {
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

export type HorizonGlowGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
}

export function HorizonGlowGradient({ colors = ["#ffb35c","#ff5f6d","#fff1d6"], base = "#050506", grain = 0.08, className, style, children, ...props }: HorizonGlowGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-horizon-glow" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-horizon-glow", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
