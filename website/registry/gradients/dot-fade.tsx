// designlang gradient: Dot field. A fine grid of lime dots that fades out towards the edges. Technical, tidy and quiet.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/dot-fade (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-dot-fade {
  --g1: #d4f56b;
  --gb: #070809;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(ellipse 70% 60% at 50% 42%, transparent 0%, var(--gb) 85%),
    radial-gradient(circle, color-mix(in oklch, var(--g1) 45%, transparent) 1px, transparent 1.6px);
  background-size: auto, 22px 22px;
}
`

export type DotFadeGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (1). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
}

export function DotFadeGradient({ colors = ["#d4f56b"], base = "#070809", className, style, children, ...props }: DotFadeGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-dot-fade" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-dot-fade", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
