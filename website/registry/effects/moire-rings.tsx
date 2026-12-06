"use client"

// designlang effects: Moiré rings.
// Written for the library; no third-party code.
// Two or three sets of fine concentric rings whose centres drift slowly past
// each other, so the lines interfere and the pattern between them keeps
// shifting. The spacing breathes, crossings brighten, and one centre follows
// the pointer. Falls back to still CSS rings without WebGL.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type MoireRingsProps = {
  /** Distance between rings, in pixels. */
  spacing?: number
  /** Thickness of each line, in pixels. */
  thickness?: number
  /** How many sets of rings: 2 or 3. */
  sets?: number
  /** How fast the centres drift. 1 is slow. */
  speed?: number
  /** How far the centres wander from the middle, 0 to 1 of the shorter side. */
  drift?: number
  /** Colour of the first set. Any CSS colour. */
  color?: string
  /** Colour of the second set. */
  secondColor?: string
  /** Whether the second set's centre follows the pointer. */
  follow?: boolean
  className?: string
  children?: React.ReactNode
}

// The moment the still picture shows, and where the motion starts from.
const START = 10

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_thick;
uniform float u_sets;
uniform vec3 u_gaps;
uniform vec2 u_a;
uniform vec2 u_b;
uniform vec2 u_c;
uniform vec3 u_page;
uniform vec3 u_ink;
uniform vec3 u_first;
uniform vec3 u_second;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// How much of this pixel a ring line covers. x is the distance from the
// centre in pixels; the edge is softened over one pixel, so lines stay crisp
// without shimmering.
float rings(float x, float gap) {
  float off = abs(fract(x / gap) - 0.5) * gap;
  float edge = u_thick * 0.5;
  return (1.0 - smoothstep(edge - 0.5, edge + 0.5, off)) * min(1.0, u_thick + 0.25);
}

// A soft halo either side of each line.
float halo(float x, float gap) {
  float off = abs(fract(x / gap) - 0.5) * gap;
  return exp(-off * off / (u_thick * u_thick * 2.5 + 1.0));
}

void main() {
  vec2 at = gl_FragCoord.xy;
  float reach = max(u_size.x, u_size.y);
  float da = length(at - u_a);
  float db = length(at - u_b);
  float dc = length(at - u_c);
  float third = step(2.5, u_sets);

  // Each set is strongest near its own centre.
  float fa = 0.2 + 0.8 * exp(-da / (reach * 0.3));
  float fb = 0.2 + 0.8 * exp(-db / (reach * 0.3));
  float fc = (0.35 + 0.65 * exp(-dc / (reach * 0.36))) * third;
  float a = rings(da, u_gaps.x) * fa;
  float b = rings(db, u_gaps.y) * fb;
  float c = rings(dc, u_gaps.z) * fc;

  // The slow bands the eye sees between two sets, as a faint wash of light.
  float beat = 0.5 + 0.5 * cos(6.2832 * (da / u_gaps.x - db / u_gaps.y));
  beat = beat * beat * beat;
  // Lines are a little brighter where the two sets fall into step.
  a *= 0.7 + 0.4 * beat;
  b *= 0.7 + 0.4 * beat;
  beat *= fa * fb;
  float cross = a * b + (a + b) * c;

  vec3 mid = mix(u_first, u_second, 0.5);
  float lum = dot(u_page, vec3(0.299, 0.587, 0.114));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  // Light on a dark page.
  float ga = halo(da, u_gaps.x) * fa;
  float gb = halo(db, u_gaps.y) * fb;
  vec3 wash = mix(u_first, u_second, clamp(0.5 + (fb - fa) * 1.6, 0.0, 1.0));
  vec3 onDark = u_page + wash * beat * 0.26;
  onDark += u_first * ga * 0.34 + u_second * gb * 0.16;
  onDark += u_first * 1.15 * a + u_second * b * 0.8 + mix(mid, u_ink, 0.6) * c * 0.55;
  onDark += (u_ink * 0.5 + mid * 0.5) * cross * 0.15;

  // Ink on a light page.
  vec3 onLight = u_page * mix(vec3(1.0), wash, beat * 0.35);
  onLight = mix(onLight, u_first * 0.72, a * 0.9);
  onLight = mix(onLight, u_second * u_second * 0.6, b * 0.9);
  onLight = mix(onLight, u_ink, c * 0.5);
  onLight = mix(onLight, u_ink, cross * 0.5);
  vec3 col = mix(onLight, onDark, dark);

  col += (hash(at + floor(u_time * 24.0) * 5.17) - 0.5) * 0.01;
  gl_FragColor = vec4(col, 1.0);
}
`

export function MoireRings({
  spacing = 12,
  thickness = 1.6,
  sets = 2,
  speed = 1,
  drift = 0.3,
  color = "var(--primary)",
  secondColor = "var(--ring)",
  follow = true,
  className,
  children,
}: MoireRingsProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // The motion's own clock, so a change of speed never makes the picture jump,
  // and the eased pointer (0 to 1 across the canvas, y up).
  const state = React.useRef({ phase: START, last: 0, x: 0.5, y: 0.5, pull: 0, toX: 0.5, toY: 0.5, inside: false })

  React.useEffect(() => {
    if (reduced || !follow) return
    const s = state.current
    const move = (event: PointerEvent) => {
      const box = canvas.current?.getBoundingClientRect()
      if (!box || !box.width || !box.height) return
      const x = (event.clientX - box.left) / box.width
      const y = (event.clientY - box.top) / box.height
      s.inside = x >= 0 && y >= 0 && x <= 1 && y <= 1
      if (s.inside) {
        s.toX = x
        s.toY = 1 - y
      }
    }
    const leave = () => {
      s.inside = false
    }
    window.addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    return () => {
      window.removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", leave)
      s.inside = false
    }
  }, [reduced, follow])

  const supported = useShader(
    canvas,
    {
      fragment: FRAGMENT,
      maxDpr: 1.5,
      stillAt: START,
      uniforms(read) {
        const s = state.current
        const now = performance.now()
        const delta = s.last ? Math.min((now - s.last) / 1000, 0.064) : 0
        s.last = now
        const el = canvas.current
        const width = el?.width || 1
        const height = el?.height || 1
        const ratio = el && el.clientWidth ? width / el.clientWidth : 1
        if (reduced) {
          s.phase = START
          s.pull = 0
        } else {
          s.phase += delta * speed
          if (s.pull < 0.02 && s.inside) {
            s.x = s.toX
            s.y = s.toY
          }
          const k = 1 - Math.exp(-delta * 5)
          s.x += (s.toX - s.x) * k
          s.y += (s.toY - s.y) * k
          s.pull += ((s.inside && follow ? 1 : 0) - s.pull) * (1 - Math.exp(-delta * 3))
        }
        const t = s.phase
        const far = clamp(drift) * Math.min(width, height)
        const gap = clamp(spacing, 3, 80) * ratio
        // Each centre wanders on its own slow loop around the middle.
        const a = [width / 2 + far * Math.cos(t * 0.17 + 0.4), height / 2 + far * 0.8 * Math.sin(t * 0.23 + 1.1)]
        let b = [width / 2 - far * Math.cos(t * 0.15 + 0.9), height / 2 - far * 0.8 * Math.sin(t * 0.2 + 0.6)]
        const c = [width / 2 + far * 0.9 * Math.sin(t * 0.11 + 5.2), height / 2 + far * 0.7 * Math.cos(t * 0.15 + 0.7)]
        b = [b[0] + (s.x * width - b[0]) * s.pull, b[1] + (s.y * height - b[1]) * s.pull]
        return {
          u_thick: clamp(thickness, 0.4, 8) * ratio,
          u_sets: sets >= 3 ? 3 : 2,
          // The spacing breathes, each set out of step with the others.
          u_gaps: [
            gap * (1 + 0.05 * Math.sin(t * 0.31)),
            gap * (1.07 + 0.05 * Math.sin(t * 0.27 + 2.1)),
            gap * (0.93 + 0.05 * Math.sin(t * 0.23 + 4.2)),
          ],
          u_a: a,
          u_b: b,
          u_c: c,
          u_page: read("var(--background)"),
          u_ink: read("var(--foreground)"),
          u_first: read(color),
          u_second: read(secondColor),
        }
      },
    },
    [spacing, thickness, sets, speed, drift, color, secondColor, follow]
  )

  // The same rings as still CSS gradients: what the server sends, and what
  // stays when WebGL is missing.
  const gap = clamp(spacing, 3, 80)
  const line = clamp(thickness, 0.4, 8)
  const far = Math.round(clamp(drift) * 40)
  const set = (at: string, tone: string, size: number) =>
    `repeating-radial-gradient(circle at ${at}, color-mix(in oklab, ${tone} 70%, transparent) 0 ${line}px, transparent ${line + 0.5}px ${size}px)`
  const still = [
    set(`${50 + far}% ${50 - far * 0.6}%`, color, gap),
    set(`${50 - far}% ${50 + far * 0.6}%`, secondColor, gap * 1.07),
  ].join(", ")

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: still }} />
      <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 -z-10 size-full", !supported && "hidden")} />
      {children}
    </div>
  )
}
