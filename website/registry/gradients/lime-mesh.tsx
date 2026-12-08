// designlang gradient: Lime mesh. Electric lime, emerald and cyan breaking out of near black. Loud, confident and very now.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/lime-mesh (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-lime-mesh {
  --g1: #d4f56b;
  --g2: #2bd99f;
  --g3: #1fb5d6;
  --gb: #07090a;
  --g-grain: 0.1;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(at 18% 22%, var(--g1) 0px, transparent 46%),
    radial-gradient(at 86% 30%, var(--g2) 0px, transparent 46%),
    radial-gradient(at 52% 100%, var(--g3) 0px, transparent 46%);
  background-size: 125% 125%, 125% 125%, 125% 125%;
  animation: dl-gradient-lime-mesh-drift 22s ease-in-out infinite alternate;
}

.dl-gradient-lime-mesh::after {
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

@keyframes dl-gradient-lime-mesh-drift {
  from { background-position: 0% 0%, 100% 0%, 100% 100%; }
  to { background-position: 100% 100%, 0% 100%, 50% 0%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-lime-mesh { animation: none; background-size: auto; }
}
`

export type LimeMeshGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function LimeMeshGradient({ colors = ["#d4f56b","#2bd99f","#1fb5d6"], base = "#07090a", grain = 0.1, animate = true, className, style, children, ...props }: LimeMeshGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "auto" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-lime-mesh" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-lime-mesh", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
