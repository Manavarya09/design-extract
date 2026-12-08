// designlang gradient: Grid glow. A blueprint grid lit from above by a soft teal and lime glow. A developer tool favourite.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/grid-glow (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-grid-glow {
  --g1: #2dd4bf;
  --g2: #d4f56b;
  --gb: #050607;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(ellipse 80% 70% at 50% 28%, transparent 25%, var(--gb) 80%),
    linear-gradient(to right, color-mix(in oklch, var(--g1) 18%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in oklch, var(--g1) 18%, transparent) 1px, transparent 1px),
    radial-gradient(ellipse 50% 40% at 50% 18%, color-mix(in oklch, var(--g2) 30%, transparent), transparent 70%);
  background-size: auto, 48px 48px, 48px 48px, auto;
}
`

export type GridGlowGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (2). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
}

export function GridGlowGradient({ colors = ["#2dd4bf","#d4f56b"], base = "#050607", className, style, children, ...props }: GridGlowGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-grid-glow" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-grid-glow", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
