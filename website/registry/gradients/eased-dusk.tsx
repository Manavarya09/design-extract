// designlang gradient: Eased dusk. Night blue into coral into gold, with eased stops so there is no hard band anywhere.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/eased-dusk (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-eased-dusk {
  --g1: #0b1d3a;
  --g2: #e8616d;
  --g3: #f9c86b;
  --g-grain: 0.05;
  position: relative;
  isolation: isolate;
  background-color: var(--g1);
  background-image:
    linear-gradient(180deg in oklch, var(--g1) 0%, color-mix(in oklch, var(--g1) 82%, var(--g2)) 18%, color-mix(in oklch, var(--g1) 50%, var(--g2)) 33%, var(--g2) 52%, color-mix(in oklch, var(--g2) 50%, var(--g3)) 74%, var(--g3) 100%);
}

.dl-gradient-eased-dusk::after {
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

export type EasedDuskGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** How much film grain, 0 to 1. */
  grain?: number
}

export function EasedDuskGradient({ colors = ["#0b1d3a","#e8616d","#f9c86b"], grain = 0.05, className, style, children, ...props }: EasedDuskGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--g-grain": grain } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-eased-dusk" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-eased-dusk", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
