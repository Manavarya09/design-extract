// designlang gradient: Aurora veil. Curtains of teal, lime and cyan hanging from the top edge and fading into the dark.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/aurora-veil (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-aurora-veil {
  --g1: #2dd4bf;
  --g2: #a3e635;
  --g3: #22d3ee;
  --gb: #04070b;
  --g-grain: 0.1;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    linear-gradient(to bottom, transparent 35%, var(--gb) 96%),
    radial-gradient(ellipse 26% 85% at 18% 0%, color-mix(in oklch, var(--g1) 80%, transparent), transparent 70%),
    radial-gradient(ellipse 20% 75% at 46% 0%, color-mix(in oklch, var(--g2) 70%, transparent), transparent 70%),
    radial-gradient(ellipse 30% 90% at 78% 0%, color-mix(in oklch, var(--g3) 75%, transparent), transparent 70%);
  background-size: 125% 125%, 125% 125%, 125% 125%, 125% 125%;
  animation: dl-gradient-aurora-veil-drift 20s ease-in-out infinite alternate;
}

.dl-gradient-aurora-veil::after {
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

@keyframes dl-gradient-aurora-veil-drift {
  from { background-position: 0% 0%, 100% 0%, 100% 100%, 0% 100%; }
  to { background-position: 100% 100%, 0% 100%, 50% 0%, 100% 50%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-aurora-veil { animation: none; background-size: auto; }
}
`

export type AuroraVeilGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function AuroraVeilGradient({ colors = ["#2dd4bf","#a3e635","#22d3ee"], base = "#04070b", grain = 0.1, animate = true, className, style, children, ...props }: AuroraVeilGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "auto" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-aurora-veil" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-aurora-veil", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
