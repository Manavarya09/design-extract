// designlang gradient: Harbor mesh. Teal, ocean blue and a warm sand corner on deep navy. A calm, expensive backdrop for a hero.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/harbor-mesh (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-harbor-mesh {
  --g1: #1fb6a6;
  --g2: #3b82f6;
  --g3: #f4c38a;
  --g4: #0e7490;
  --gb: #0a1324;
  --g-grain: 0.08;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(at 12% 18%, var(--g1) 0px, transparent 52%),
    radial-gradient(at 88% 10%, var(--g2) 0px, transparent 52%),
    radial-gradient(at 80% 88%, var(--g3) 0px, transparent 52%),
    radial-gradient(at 16% 94%, var(--g4) 0px, transparent 52%);
  background-size: 125% 125%, 125% 125%, 125% 125%, 125% 125%;
  animation: dl-gradient-harbor-mesh-drift 26s ease-in-out infinite alternate;
}

.dl-gradient-harbor-mesh::after {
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

@keyframes dl-gradient-harbor-mesh-drift {
  from { background-position: 0% 0%, 100% 0%, 100% 100%, 0% 100%; }
  to { background-position: 100% 100%, 0% 100%, 50% 0%, 100% 50%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-harbor-mesh { animation: none; background-size: auto; }
}
`

export type HarborMeshGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (4). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function HarborMeshGradient({ colors = ["#1fb6a6","#3b82f6","#f4c38a","#0e7490"], base = "#0a1324", grain = 0.08, animate = true, className, style, children, ...props }: HarborMeshGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "auto" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-harbor-mesh" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-harbor-mesh", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
