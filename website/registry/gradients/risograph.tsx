// designlang gradient: Risograph. Overlapping circles of coral, teal and yellow, multiplied like riso ink on paper.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/risograph (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-risograph {
  --g1: #ff5a5f;
  --g2: #1fa2a6;
  --g3: #ffd23f;
  --gb: #f4efe4;
  --g-grain: 0.28;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(circle at 36% 44%, color-mix(in oklch, var(--g1) 85%, transparent) 0 27%, transparent 27.4%),
    radial-gradient(circle at 62% 56%, color-mix(in oklch, var(--g2) 80%, transparent) 0 25%, transparent 25.4%),
    radial-gradient(circle at 50% 30%, color-mix(in oklch, var(--g3) 85%, transparent) 0 16%, transparent 16.4%);
  background-blend-mode: multiply;
}

.dl-gradient-risograph::after {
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

export type RisographGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
}

export function RisographGradient({ colors = ["#ff5a5f","#1fa2a6","#ffd23f"], base = "#f4efe4", grain = 0.28, className, style, children, ...props }: RisographGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-risograph" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-risograph", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
