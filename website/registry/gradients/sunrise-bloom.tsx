// designlang gradient: Sunrise bloom. Apricot and rose blooming from one corner, with a small answer of light across the page.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/sunrise-bloom (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-sunrise-bloom {
  --g1: #ff9f68;
  --g2: #ff5e8a;
  --g3: #ffd29d;
  --gb: #1a0f14;
  --g-grain: 0.1;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(circle at 92% 8%, color-mix(in oklch, var(--g3) 45%, transparent), transparent 30%),
    radial-gradient(ellipse 90% 90% at 0% 100% in oklch, var(--g1), color-mix(in oklch, var(--g2) 75%, transparent) 32%, transparent 70%);
  background-size: 125% 125%, 125% 125%;
  animation: dl-gradient-sunrise-bloom-drift 26s ease-in-out infinite alternate;
}

.dl-gradient-sunrise-bloom::after {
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

@keyframes dl-gradient-sunrise-bloom-drift {
  from { background-position: 0% 0%, 100% 0%; }
  to { background-position: 100% 100%, 0% 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-sunrise-bloom { animation: none; background-size: auto; }
}
`

export type SunriseBloomGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function SunriseBloomGradient({ colors = ["#ff9f68","#ff5e8a","#ffd29d"], base = "#1a0f14", grain = 0.1, animate = true, className, style, children, ...props }: SunriseBloomGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "auto" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-sunrise-bloom" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-sunrise-bloom", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
