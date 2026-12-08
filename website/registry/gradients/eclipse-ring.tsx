// designlang gradient: Eclipse ring. A dark disc with a burning corona. A striking stage for one number, one logo or one word.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/eclipse-ring (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-eclipse-ring {
  --g1: #ffd27a;
  --g2: #ff7b54;
  --gb: #030405;
  --g-grain: 0.1;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(circle at 50% 55%, var(--gb) 0 21%, var(--g1) 22.5%, color-mix(in oklch, var(--g2) 60%, transparent) 25%, transparent 46%);
}

.dl-gradient-eclipse-ring::after {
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

export type EclipseRingGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (2). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
}

export function EclipseRingGradient({ colors = ["#ffd27a","#ff7b54"], base = "#030405", grain = 0.1, className, style, children, ...props }: EclipseRingGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-eclipse-ring" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-eclipse-ring", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
