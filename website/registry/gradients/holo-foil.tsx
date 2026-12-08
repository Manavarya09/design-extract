// designlang gradient: Holo foil. A pastel holographic foil that turns slowly, with a highlight like light on a card.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/holo-foil (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-holo-foil {
  --g1: #9be7ff;
  --g2: #c6ffb0;
  --g3: #ffe9a3;
  --g4: #ffb8c9;
  --g-grain: 0.06;
  position: relative;
  isolation: isolate;
  background-color: var(--g1);
  background-image:
    radial-gradient(circle at 28% 22%, color-mix(in oklch, #ffffff 55%, transparent), transparent 42%),
    conic-gradient(from calc(var(--g-angle) + 0deg) at 50% 50% in oklch, var(--g1), var(--g2), var(--g3), var(--g4), var(--g1));
  animation: dl-gradient-holo-foil-spin 16s linear infinite;
}

.dl-gradient-holo-foil::after {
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

@property --g-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

@keyframes dl-gradient-holo-foil-spin {
  to { --g-angle: 360deg; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-holo-foil { animation: none; }
}
`

export type HoloFoilGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (4). Any CSS colour. */
  colors?: string[]
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function HoloFoilGradient({ colors = ["#9be7ff","#c6ffb0","#ffe9a3","#ffb8c9"], grain = 0.06, animate = true, className, style, children, ...props }: HoloFoilGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--g-grain": grain, ...(animate ? {} : { animation: "none" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-holo-foil" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-holo-foil", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
