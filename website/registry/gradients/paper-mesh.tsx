// designlang gradient: Paper mesh. The faintest sky, blush, lime and apricot on white. Barely there, so text sits on it easily.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/paper-mesh (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-paper-mesh {
  --g1: #cfe8ff;
  --g2: #ffd6e0;
  --g3: #e7f7b8;
  --g4: #ffe9c7;
  --gb: #fbfbf8;
  --g-grain: 0.05;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(at 0% 0%, var(--g1) 0px, transparent 60%),
    radial-gradient(at 100% 0%, var(--g2) 0px, transparent 60%),
    radial-gradient(at 100% 100%, var(--g3) 0px, transparent 60%),
    radial-gradient(at 0% 100%, var(--g4) 0px, transparent 60%);
  background-size: 125% 125%, 125% 125%, 125% 125%, 125% 125%;
  animation: dl-gradient-paper-mesh-drift 34s ease-in-out infinite alternate;
}

.dl-gradient-paper-mesh::after {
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

@keyframes dl-gradient-paper-mesh-drift {
  from { background-position: 0% 0%, 100% 0%, 100% 100%, 0% 100%; }
  to { background-position: 100% 100%, 0% 100%, 50% 0%, 100% 50%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-paper-mesh { animation: none; background-size: auto; }
}
`

export type PaperMeshGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (4). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function PaperMeshGradient({ colors = ["#cfe8ff","#ffd6e0","#e7f7b8","#ffe9c7"], base = "#fbfbf8", grain = 0.05, animate = true, className, style, children, ...props }: PaperMeshGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "auto" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-paper-mesh" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-paper-mesh", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
