// designlang gradient: Sun rays. Soft rays fanning down from a warm glow above the page. Turns, very slowly, if you let it.
// It is a background: put content inside it, or use it as a section. Plain CSS, no image and no package; the colours are custom
// properties, so they can be changed from props or from your own CSS.
// From https://designlang.app/library/gradients/sun-rays (MIT).
import * as React from "react"
import { cn } from "@/lib/utils"

const CSS = `
.dl-gradient-sun-rays {
  --g1: #ffc861;
  --g2: #ff9f43;
  --gb: #fff3d6;
  position: relative;
  isolation: isolate;
  background-color: var(--gb);
  background-image:
    radial-gradient(ellipse 80% 60% at 50% 0%, color-mix(in oklch, var(--g2) 55%, transparent), transparent 70%),
    repeating-conic-gradient(from calc(var(--g-angle) + 0deg) at 50% -20%, color-mix(in oklch, var(--g1) 45%, transparent) 0deg 5deg, transparent 5deg 11deg);
  animation: dl-gradient-sun-rays-spin 90s linear infinite;
}

@property --g-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

@keyframes dl-gradient-sun-rays-spin {
  to { --g-angle: 360deg; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-sun-rays { animation: none; }
}
`

export type SunRaysGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colour stops, in order (2). Any CSS colour. */
  colors?: string[]
  /** The colour under the layers. */
  base?: string
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function SunRaysGradient({ colors = ["#ffc861","#ff9f43"], base = "#fff3d6", animate = true, className, style, children, ...props }: SunRaysGradientProps) {
  const vars = { ...Object.fromEntries(colors.map((c, i) => [`--g${i + 1}`, c])), "--gb": base, ...(animate ? {} : { animation: "none" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-sun-rays" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-sun-rays", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
