import * as React from "react"
import { cn } from "@/lib/utils"

// designlang gradient: Solar flare. Vermilion burning down into cream, butter and a hint of lime, with light raking across.
// It is a background: put content inside it, or use it as a section. The
// picture is an SVG drawn from the props (blurred, swirled shapes), so no
// image file and no package; change the colours, softness, flow or variation.
// From https://designlang.app/library/gradients/solar-flare (MIT).

const ALIGN = "xMidYMid"
const BLOBS: Shape[] = [
  { cx: 620, cy: 40, rx: 640, ry: 300, c: 0 },
  { cx: 280, cy: 760, rx: 420, ry: 260, c: 2 },
  { cx: 200, cy: 1000, rx: 380, ry: 200, c: 3 },
]
const STREAKS: Shape[] = [
  { cx: 500, cy: 370, rx: 800, ry: 40, c: 1, o: 0.85 },
  { cx: 500, cy: 505, rx: 800, ry: 25, c: 1, o: 0.7 },
  { cx: 500, cy: 670, rx: 800, ry: 60, c: 2, o: 0.6 },
  { cx: 500, cy: 250, rx: 800, ry: 20, c: 0, o: 0.6 },
]

type Shape = { cx: number; cy: number; rx: number; ry: number; r?: number; c: number; o?: number }

function paint(colors: string[], base: string, blur: number, warp: number, seed: number, angle: number): string {
  const shape = (s: Shape, o: number) => `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="${colors[s.c]}" opacity="${s.o ?? o}"${s.r == null ? "" : ` transform="rotate(${s.r} ${s.cx} ${s.cy})"`}/>`
  const blobs = BLOBS.map((s) => shape(s, 1)).join("")
  const streaks = STREAKS.map((s) => shape(s, 0.85)).join("")
  const along = Math.round(blur * 2.4)
  const across = Math.max(6, Math.round(blur * 0.32))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="${ALIGN} slice">`
    + `<filter id="w" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.0028" numOctaves="3" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${warp}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="${blur}"/></filter>`
    + (streaks ? `<filter id="s" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.02" numOctaves="2" seed="${seed + 1}"/><feDisplacementMap in="SourceGraphic" scale="${Math.round(warp * 0.5)}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="${along} ${across}"/></filter>` : "")
    + `<rect x="-200" y="-200" width="1400" height="1400" fill="${base}"/>`
    + `<g filter="url(#w)">${blobs}</g>`
    + (streaks ? `<g transform="rotate(${angle} 500 500)"><g filter="url(#s)">${streaks}</g></g>` : "")
    + "</svg>"
}

const CSS = `
.dl-gradient-solar-flare {
  --g-grain: 0.3;
  position: relative;
  isolation: isolate;
  background-color: #f5a25d;
  background-image: var(--g-image);
  background-position: center;
  background-size: 125% 125%;
  animation: dl-gradient-solar-flare-drift 30s ease-in-out infinite alternate;
}

.dl-gradient-solar-flare::after {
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

@keyframes dl-gradient-solar-flare-drift {
  from { background-position: 0% 0%; }
  to { background-position: 100% 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-solar-flare { animation: none; background-size: 100% 100%; }
}
`

export type SolarFlareGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The colours of the shapes, in order (4). Hex or any CSS colour. */
  colors?: string[]
  /** The colour under the shapes. */
  base?: string
  /** How soft the edges are: the blur, about 16 to 140. */
  softness?: number
  /** How far the shapes are pushed into swirls, 0 to about 420. */
  flow?: number
  /** Pick another shape for the swirls: any whole number from 1 to 999. */
  variation?: number
  /** The angle of the light streaks, in degrees. */
  angle?: number
  /** How much film grain, 0 to 1. */
  grain?: number
  /** Let it drift. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function SolarFlareGradient({ colors = ["#ea4a1e","#fde7c2","#f7d36a","#d6f09c"], base = "#f5a25d", softness = 60, flow = 180, variation = 12, angle = -50, grain = 0.3, animate = true, className, style, children, ...props }: SolarFlareGradientProps) {
  const image = React.useMemo(() => `url("data:image/svg+xml,${encodeURIComponent(paint(colors, base, softness, flow, variation, angle))}")`, [colors.join(), base, softness, flow, variation, angle])
  const vars = { "--g-image": image, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "100% 100%" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-solar-flare" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-solar-flare", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
