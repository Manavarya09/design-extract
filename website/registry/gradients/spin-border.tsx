// designlang gradient: Spinning border. A lime and teal light running round the edge of a card. For the plan you recommend.
// It is a card with a gradient edge: put its content inside it. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/spin-border (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-spin-border {
  --g1: #d4f56b;
  --g2: #2dd4bf;
  --g3: #1d2026;
  --gb: #0b0c0e;
  --g-edge: 2px;
  border: var(--g-edge) solid transparent;
  background:
    linear-gradient(var(--gb), var(--gb)) padding-box,
    conic-gradient(from calc(var(--g-angle) + 0deg), var(--g3) 0deg 200deg, var(--g2) 280deg, var(--g1) 340deg, var(--g3) 360deg) border-box;
  animation: dl-gradient-spin-border-spin 4s linear infinite;
}

@property --g-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

@keyframes dl-gradient-spin-border-spin {
  to { --g-angle: 360deg; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-spin-border { animation: none; }
}
`

export type SpinBorderGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function SpinBorderGradient({ colors = ["#d4f56b","#2dd4bf","#1d2026"], base = "#0b0c0e", animate = true, className, style, children, ...props }: SpinBorderGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, ...(animate ? {} : { animation: "none" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-spin-border" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-spin-border", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
