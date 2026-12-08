// designlang gradient: Headline fill. Lime, teal and sky running through a headline, sliding slowly so it catches the eye once.
// It is a fill for text: wrap a headline in it. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/headline-fill (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-headline-fill {
  --g1: #d4f56b;
  --g2: #5eead4;
  --g3: #38bdf8;
  background-image:
    linear-gradient(90deg in oklch, var(--g1), var(--g2), var(--g3), var(--g1));
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: dl-gradient-headline-fill-pan 8s ease-in-out infinite alternate;
}

@keyframes dl-gradient-headline-fill-pan {
  from { background-position: 0% 50%; }
  to { background-position: 100% 50%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-headline-fill { animation: none; }
}
`

export type HeadlineFillGradientProps = React.HTMLAttributes<HTMLSpanElement> & {
  /** The colour stops, in order (3). Any CSS colour. */
  colors?: string[]
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function HeadlineFillGradient({ colors = ["#d4f56b","#5eead4","#38bdf8"], animate = true, className, style, children, ...props }: HeadlineFillGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), ...(animate ? {} : { animation: "none" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-headline-fill" precedence="default">{CSS}</style>
      <span className={cn("dl-gradient-headline-fill", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </span>
    </>
  )
}
