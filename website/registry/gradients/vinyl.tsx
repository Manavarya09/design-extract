// designlang gradient: Vinyl. Record grooves with a lime label and two glints of light turning on the surface.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/vinyl (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-vinyl {
  --g1: #d4f56b;
  --g2: #1b1c1f;
  --gb: #0a0a0b;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(circle at 50% 50%, var(--g1) 0 9%, var(--g2) 9.4% 10%, transparent 10.4%),
    conic-gradient(from calc(var(--g-angle) + 0deg) at 50% 50%, transparent 0deg, color-mix(in oklch, #ffffff 14%, transparent) 40deg, transparent 80deg 180deg, color-mix(in oklch, #ffffff 14%, transparent) 220deg, transparent 260deg),
    repeating-radial-gradient(circle at 50% 50%, var(--g2) 0 2px, color-mix(in oklch, var(--g2) 55%, #000000) 2px 3px);
  animation: dl-gradient-vinyl-spin 8s linear infinite;
}

@property --g-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

@keyframes dl-gradient-vinyl-spin {
  to { --g-angle: 360deg; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-vinyl { animation: none; }
}
`

export type VinylGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (2). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function VinylGradient({ colors = ["#d4f56b","#1b1c1f"], base = "#0a0a0b", animate = true, className, style, children, ...props }: VinylGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, ...(animate ? {} : { animation: "none" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-vinyl" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-vinyl", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
