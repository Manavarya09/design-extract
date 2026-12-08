// designlang gradient: Liquid chrome. Polished metal: bands of white, steel and near black folded round a point.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/chrome (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-chrome {
  --g1: #f2f4f7;
  --g2: #8a929e;
  --g3: #2b2f36;
  --g4: #c9ced6;
  --g-grain: 0.05;
  position: relative;
  isolation: isolate;
  background-color: var(--g1);
  background-image:
    linear-gradient(160deg, color-mix(in oklch, #ffffff 22%, transparent), transparent 40%),
    conic-gradient(from calc(var(--g-angle) + 20deg) at 50% 42%, var(--g1), var(--g2) 12%, var(--g3) 24%, var(--g4) 38%, var(--g2) 52%, var(--g1) 64%, var(--g3) 80%, var(--g4) 92%, var(--g1));
  animation: dl-gradient-chrome-spin 22s linear infinite;
}

.dl-gradient-chrome::after {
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

@keyframes dl-gradient-chrome-spin {
  to { --g-angle: 360deg; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-chrome { animation: none; }
}
`

export type ChromeGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (4). Any CSS colour. */
  colors?: string[]
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function ChromeGradient({ colors = ["#f2f4f7","#8a929e","#2b2f36","#c9ced6"], grain = 0.05, animate = true, className, style, children, ...props }: ChromeGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--g-grain": grain, ...(animate ? {} : { animation: "none" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-chrome" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-chrome", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
