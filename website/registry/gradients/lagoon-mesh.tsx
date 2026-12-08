// designlang gradient: Lagoon mesh. Aqua, sky and seafoam over deep teal, like light through shallow water.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/lagoon-mesh (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-lagoon-mesh {
  --g1: #5eead4;
  --g2: #0ea5e9;
  --g3: #99f6e4;
  --g4: #134e4a;
  --gb: #022c33;
  --g-grain: 0.08;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(at 20% 10%, var(--g1) 0px, transparent 50%),
    radial-gradient(at 90% 40%, var(--g2) 0px, transparent 50%),
    radial-gradient(at 60% 90%, var(--g3) 0px, transparent 50%),
    radial-gradient(at 4% 70%, var(--g4) 0px, transparent 50%);
  background-size: 125% 125%, 125% 125%, 125% 125%, 125% 125%;
  animation: dl-gradient-lagoon-mesh-drift 28s ease-in-out infinite alternate;
}

.dl-gradient-lagoon-mesh::after {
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

@keyframes dl-gradient-lagoon-mesh-drift {
  from { background-position: 0% 0%, 100% 0%, 100% 100%, 0% 100%; }
  to { background-position: 100% 100%, 0% 100%, 50% 0%, 100% 50%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-lagoon-mesh { animation: none; background-size: auto; }
}
`

export type LagoonMeshGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (4). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function LagoonMeshGradient({ colors = ["#5eead4","#0ea5e9","#99f6e4","#134e4a"], base = "#022c33", grain = 0.08, animate = true, className, style, children, ...props }: LagoonMeshGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "auto" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-lagoon-mesh" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-lagoon-mesh", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
