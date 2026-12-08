// designlang gradient: Sheen border. A hairline edge that catches the light at the top and fades along the sides. Glass without the blur.
// It is a card with a gradient edge: put its content inside it. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/sheen-border (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-sheen-border {
  --g1: #ffffff;
  --g2: #3a3f47;
  --gb: #0b0c0e;
  --g-edge: 1px;
  border: var(--g-edge) solid transparent;
  background:
    linear-gradient(var(--gb), var(--gb)) padding-box,
    linear-gradient(170deg, color-mix(in oklch, var(--g1) 75%, transparent), var(--g2) 35%, var(--g2) 70%, color-mix(in oklch, var(--g1) 30%, transparent)) border-box;
}
`

export type SheenBorderGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (2). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
}

export function SheenBorderGradient({ colors = ["#ffffff","#3a3f47"], base = "#0b0c0e", className, style, children, ...props }: SheenBorderGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-sheen-border" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-sheen-border", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
