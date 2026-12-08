// designlang gradient: Ember mesh. Ember orange, crimson and amber glowing out of black. Heat for launches and dark landing pages.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/ember-mesh (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-ember-mesh {
  --g1: #ff6a2b;
  --g2: #e11d48;
  --g3: #fbbf24;
  --gb: #0c0605;
  --g-grain: 0.12;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(at 0% 100%, var(--g1) 0px, transparent 48%),
    radial-gradient(at 100% 80%, var(--g2) 0px, transparent 48%),
    radial-gradient(at 40% 70%, var(--g3) 0px, transparent 48%);
  background-size: 125% 125%, 125% 125%, 125% 125%;
  animation: dl-gradient-ember-mesh-drift 24s ease-in-out infinite alternate;
}

.dl-gradient-ember-mesh::after {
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

@keyframes dl-gradient-ember-mesh-drift {
  from { background-position: 0% 0%, 100% 0%, 100% 100%; }
  to { background-position: 100% 100%, 0% 100%, 50% 0%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-ember-mesh { animation: none; background-size: auto; }
}
`

export type EmberMeshGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function EmberMeshGradient({ colors = ["#ff6a2b","#e11d48","#fbbf24"], base = "#0c0605", grain = 0.12, animate = true, className, style, children, ...props }: EmberMeshGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "auto" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-ember-mesh" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-ember-mesh", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
