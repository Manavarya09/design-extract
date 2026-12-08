// designlang gradient: Sea glass. Mint, sky and a pale lime, cool and clean. Good behind dark text and product screenshots.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/sea-glass (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-sea-glass {
  --g1: #b8f2e6;
  --g2: #7ec8f2;
  --g3: #e9f9c9;
  position: relative;
  isolation: isolate;
  background-color: var(--g1);
  background-image:
    linear-gradient(160deg in oklch, var(--g1), var(--g2) 55%, var(--g3));
}
`

export type SeaGlassGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
}

export function SeaGlassGradient({ colors = ["#b8f2e6","#7ec8f2","#e9f9c9"], className, style, children, ...props }: SeaGlassGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-sea-glass" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-sea-glass", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
