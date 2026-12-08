// designlang gradient: Film sunset. Orange, rose and pale gold under heavy film grain. Warm, analogue and a little nostalgic.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/film-sunset (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-film-sunset {
  --g1: #ff8a3d;
  --g2: #ff3d6e;
  --g3: #ffd58a;
  --gb: #1d0e0a;
  --g-grain: 0.32;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(at 20% 100%, var(--g1) 0px, transparent 58%),
    radial-gradient(at 90% 70%, var(--g2) 0px, transparent 58%),
    radial-gradient(at 60% 0%, var(--g3) 0px, transparent 58%);
  background-size: 125% 125%, 125% 125%, 125% 125%;
  animation: dl-gradient-film-sunset-drift 30s ease-in-out infinite alternate;
}

.dl-gradient-film-sunset::after {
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

@keyframes dl-gradient-film-sunset-drift {
  from { background-position: 0% 0%, 100% 0%, 100% 100%; }
  to { background-position: 100% 100%, 0% 100%, 50% 0%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-film-sunset { animation: none; background-size: auto; }
}
`

export type FilmSunsetGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function FilmSunsetGradient({ colors = ["#ff8a3d","#ff3d6e","#ffd58a"], base = "#1d0e0a", grain = 0.32, animate = true, className, style, children, ...props }: FilmSunsetGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "auto" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-film-sunset" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-film-sunset", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
