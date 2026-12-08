// designlang gradient: Sorbet. Mango into pink, mixed in OKLCH so the middle stays juicy instead of grey.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/sorbet (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-sorbet {
  --g1: #ffb347;
  --g2: #ff6f91;
  position: relative;
  isolation: isolate;
  background-color: var(--g1);
  background-image:
    linear-gradient(135deg in oklch, var(--g1), var(--g2));
}
`

export type SorbetGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (2). Any CSS colour. */
  colors?: string[]
}

export function SorbetGradient({ colors = ["#ffb347","#ff6f91"], className, style, children, ...props }: SorbetGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-sorbet" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-sorbet", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
