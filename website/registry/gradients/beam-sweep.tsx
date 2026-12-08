// designlang gradient: Radar sweep. One bright beam sweeping round over faint rings. For live data, monitoring and search.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/beam-sweep (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-beam-sweep {
  --g1: #7cf5c4;
  --gb: #040608;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    conic-gradient(from calc(var(--g-angle) + 0deg) at 50% 50%, transparent 0deg 290deg, color-mix(in oklch, var(--g1) 12%, transparent) 320deg, var(--g1) 359deg, transparent 360deg),
    repeating-radial-gradient(circle at 50% 50%, transparent 0 47px, color-mix(in oklch, var(--g1) 18%, transparent) 48px 49px);
  animation: dl-gradient-beam-sweep-spin 6s linear infinite;
}

@property --g-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

@keyframes dl-gradient-beam-sweep-spin {
  to { --g-angle: 360deg; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-beam-sweep { animation: none; }
}
`

export type BeamSweepGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (1). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function BeamSweepGradient({ colors = ["#7cf5c4"], base = "#040608", animate = true, className, style, children, ...props }: BeamSweepGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, ...(animate ? {} : { animation: "none" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-beam-sweep" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-beam-sweep", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
