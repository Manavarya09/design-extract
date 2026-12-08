import * as React from "react"
import { cn } from "@/lib/utils"

// designlang gradient: Cobalt rush. Deep cobalt with bright blue light rushing across it and a pale sky breaking in.
// It is a background: put content inside it, or use it as a section. The
// picture is an SVG drawn from the props (blurred, swirled shapes), so no
// image file and no package; change the colours, softness, flow or variation.
// From https://designlang.app/library/gradients/cobalt-rush (MIT).

const ALIGN = "xMidYMid"
const BLOBS: Shape[] = [
  { cx: 300, cy: 160, rx: 520, ry: 260, c: 1 },
  { cx: 700, cy: 520, rx: 520, ry: 300, c: 0 },
  { cx: 780, cy: 980, rx: 520, ry: 240, c: 2, o: 0.9 },
  { cx: 120, cy: 700, rx: 300, ry: 240, c: 3 },
]
const STREAKS: Shape[] = [
  { cx: 500, cy: 375, rx: 800, ry: 35, c: 2, o: 0.6 },
  { cx: 500, cy: 495, rx: 800, ry: 25, c: 3, o: 0.7 },
  { cx: 500, cy: 625, rx: 800, ry: 45, c: 1, o: 0.8 },
  { cx: 500, cy: 740, rx: 800, ry: 20, c: 2, o: 0.5 },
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
.dl-gradient-cobalt-rush {
  --g-grain: 0.3;
  position: relative;
  isolation: isolate;
  background-color: #1b3fbd;
  background-image: var(--g-image);
  background-position: center;
  background-size: 125% 125%;
  animation: dl-gradient-cobalt-rush-drift 30s ease-in-out infinite alternate;
}

.dl-gradient-cobalt-rush::after {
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

@keyframes dl-gradient-cobalt-rush-drift {
  from { background-position: 0% 0%; }
  to { background-position: 100% 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .dl-gradient-cobalt-rush { animation: none; background-size: 100% 100%; }
}
`

export type CobaltRushGradientProps = React.HTMLAttributes<HTMLDivElement> & {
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

export function CobaltRushGradient({ colors = ["#0a2894","#5c8bff","#e1e9ff","#081650"], base = "#1b3fbd", softness = 55, flow = 180, variation = 6, angle = -32, grain = 0.3, animate = true, className, style, children, ...props }: CobaltRushGradientProps) {
  const image = React.useMemo(() => `url("data:image/svg+xml,${encodeURIComponent(paint(colors, base, softness, flow, variation, angle))}")`, [colors.join(), base, softness, flow, variation, angle])
  const vars = { "--g-image": image, "--g-grain": grain, ...(animate ? {} : { animation: "none", backgroundSize: "100% 100%" }) } as React.CSSProperties
  return (
    <>
      <style href="dl-gradient-cobalt-rush" precedence="default">{CSS}</style>
      <div className={cn("dl-gradient-cobalt-rush", className)} style={{ ...vars, ...style }} {...props}>
        {children}
      </div>
    </>
  )
}
