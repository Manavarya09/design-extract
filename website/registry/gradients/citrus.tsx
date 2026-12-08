// designlang gradient: Citrus. Lime, lemon and fresh green. Bright and optimistic for calls to action and banners.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/citrus (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-citrus {
  --g1: #d4f56b;
  --g2: #ffe45c;
  --g3: #7ee8a1;
  position: relative;
  isolation: isolate;
  background-color: var(--g1);
  background-image:
    linear-gradient(120deg in oklch, var(--g1), var(--g2) 50%, var(--g3));
}
`

export type CitrusGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
}

export function CitrusGradient({ colors = ["#d4f56b","#ffe45c","#7ee8a1"], className, style, children, ...props }: CitrusGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-citrus" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-citrus", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
