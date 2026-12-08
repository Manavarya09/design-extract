// designlang gradient: Northern drift. Diagonal bands of green, cyan and lime sliding slowly across the sky.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/northern-drift (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-northern-drift {
  --g1: #34d399;
  --g2: #06b6d4;
  --g3: #bef264;
  --gb: #02060a;
  --g-grain: 0.1;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    linear-gradient(115deg, transparent 18%, color-mix(in oklch, var(--g1) 55%, transparent) 32%, transparent 46%),
    linear-gradient(115deg, transparent 40%, color-mix(in oklch, var(--g2) 50%, transparent) 54%, transparent 66%),
    linear-gradient(115deg, transparent 62%, color-mix(in oklch, var(--g3) 40%, transparent) 74%, transparent 86%);
  background-size: 125% 125%, 125% 125%, 125% 125%;
  animation: dl-gradient-northern-drift-drift 18s ease-in-out infinite alternate;
}

.dl-gradient-northern-drift::after {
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

@keyframes dl-gradient-northern-drift-drift {
  from { background-position: 0% 0%, 100% 0%, 100% 100%; }
  to { background-position: 100% 100%, 0% 100%, 50% 0%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-northern-drift { animation: none; background-size: auto; }
}
`

export type NorthernDriftGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function NorthernDriftGradient({ colors = ["#34d399","#06b6d4","#bef264"], base = "#02060a", grain = 0.1, animate = true, className, style, children, ...props }: NorthernDriftGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "auto" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-northern-drift" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-northern-drift", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
