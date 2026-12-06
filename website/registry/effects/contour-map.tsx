"use client"

// designlang effects: Contour map.
// Written for the library; no third-party code.
// Contour lines like those on a walking map: the level lines of a smooth,
// slowly changing height field, drawn by a shader so they stay sharp and
// carry a soft glow. Every fifth line is heavier and takes the second colour,
// the high ground is tinted, and the pointer raises a small hill.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type ContourMapProps = {
  /** How many contour lines span the field's height range. */
  levels?: number
  /** Size of the hills and valleys, in pixels. */
  scale?: number
  /** How fast the land shifts: 0 holds it still. */
  speed?: number
  /** Line thickness, in pixels. Index lines are drawn heavier. */
  thickness?: number
  /** Strength of the lines and tint, 0 to 1. Lower it behind long text. */
  intensity?: number
  /** Soft light around the lines, 0 to 1. */
  glow?: number
  /** Whether the pointer raises a hill. */
  hill?: boolean
  /** Colour of the ordinary lines and the tint on high ground. Any CSS colour. */
  color?: string
  /** Colour of every fifth, heavier line. */
  indexColor?: string
  className?: string
  children?: React.ReactNode
}

// The moment the still picture shows, and where the motion starts from.
const START = 12

const FRAGMENT = `
uniform vec2 u_size;
uniform float u_time;
uniform float u_dpr;
uniform float u_phase;
uniform float u_levels;
uniform float u_scale;
uniform float u_thick;
uniform float u_intensity;
uniform float u_glow;
uniform float u_dark;
uniform vec3 u_hill;
uniform vec3 u_page;
uniform vec3 u_line;
uniform vec3 u_index;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// The height of the land at a point, in CSS pixels from the top left.
float land(vec2 p) {
  vec2 q = p / u_scale;
  float t = u_phase;
  // A slow bend first, so the hills change shape instead of only sliding.
  q += 0.3 * vec2(sin(q.y * 1.3 + t * 0.11), cos(q.x * 1.1 - t * 0.09));
  vec2 a = vec2(q.x * 0.866 + q.y * 0.5, q.y * 0.866 - q.x * 0.5);
  vec2 b = vec2(q.x * 0.342 - q.y * 0.94, q.y * 0.342 + q.x * 0.94) * 1.9;
  float h = noise(a + vec2(t * 0.035, -t * 0.022)) * 0.62
          + noise(b + vec2(31.4 - t * 0.03, 7.7 + t * 0.041)) * 0.28
          + noise(q * 3.7 + vec2(11.1, 3.3 - t * 0.05)) * 0.1;
  vec2 d = p - u_hill.xy;
  h += u_hill.z * 0.4 * exp(-dot(d, d) / 16900.0);
  return h;
}

vec3 lay(vec3 base, vec3 c, float a) {
  return mix(mix(base, c, clamp(a, 0.0, 1.0)), base + c * a, u_dark);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y) / u_dpr;
  float h = land(p);
  vec2 slope = vec2(land(p + vec2(1.0, 0.0)) - h, land(p + vec2(0.0, 1.0)) - h);
  float count = u_levels * 1.3;
  float f = h * count;
  float n = floor(f + 0.5);
  float off = abs(f - n);
  // Distance to the nearest line, in pixels, from the slope of the land.
  float dist = off / (length(slope) * count + 0.00002);
  float index = 1.0 - step(0.5, mod(n + 2.0, 5.0));
  float half_width = u_thick * (0.5 + 0.55 * index);
  float soft = 0.75 / u_dpr;
  float line = 1.0 - smoothstep(half_width - soft, half_width + soft, dist);
  float halo = exp(-dist / (2.5 + 5.0 * index)) * smoothstep(0.5, 0.3, off) * u_glow;

  // High ground is tinted in steps, band by band, as on a printed map.
  float band = clamp(floor(f) / count, 0.0, 1.2);
  vec3 col = lay(u_page, u_line, band * band * 0.2 * u_intensity);
  col = lay(col, u_index, smoothstep(0.62, 1.0, band) * 0.07 * u_intensity);

  vec3 ink = mix(u_line, u_index, index);
  float a = (line * (0.6 + 0.4 * index) + halo * (0.22 + 0.3 * index)) * u_intensity;
  col = lay(col, ink, a);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.008;
  gl_FragColor = vec4(col, 1.0);
}
`

export function ContourMap({
  levels = 12,
  scale = 260,
  speed = 1,
  thickness = 1.1,
  intensity = 0.8,
  glow = 0.7,
  hill = true,
  color = "var(--primary)",
  indexColor = "var(--ring)",
  className,
  children,
}: ContourMapProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // The motion's own clock, so a change of speed never makes the map jump,
  // and the hill, which follows the pointer with a little lag.
  const state = React.useRef({ phase: START, last: 0, x: 0, y: 0, rise: 0, toX: 0, toY: 0, inside: false })

  React.useEffect(() => {
    if (reduced) return
    const s = state.current
    const move = (event: PointerEvent) => {
      const box = canvas.current?.getBoundingClientRect()
      if (!box) return
      const x = event.clientX - box.left
      const y = event.clientY - box.top
      s.inside = x >= 0 && y >= 0 && x <= box.width && y <= box.height
      if (s.inside) {
        s.toX = x
        s.toY = y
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
  }, [reduced])

  const supported = useShader(
    canvas,
    {
      fragment: FRAGMENT,
      stillAt: START,
      uniforms(read) {
        const s = state.current
        const now = performance.now()
        const delta = s.last ? Math.min((now - s.last) / 1000, 0.064) : 0
        s.last = now
        if (reduced) {
          s.phase = START
          s.rise = 0
        } else {
          s.phase += delta * speed
          const on = hill && s.inside
          if (on && s.rise < 0.02) {
            s.x = s.toX
            s.y = s.toY
          }
          const k = 1 - Math.exp(-delta * 7)
          s.x += (s.toX - s.x) * k
          s.y += (s.toY - s.y) * k
          s.rise += ((on ? 1 : 0) - s.rise) * (1 - Math.exp(-delta * 3.5))
        }
        const el = canvas.current
        const page = read("var(--background)")
        return {
          u_dpr: el && el.clientWidth ? el.width / el.clientWidth : 1,
          u_phase: s.phase,
          u_levels: clamp(Math.round(levels), 2, 40),
          u_scale: Math.max(60, scale),
          u_thick: Math.max(0.2, thickness),
          u_intensity: clamp(intensity),
          u_glow: clamp(glow),
          u_dark: page[0] * 0.3 + page[1] * 0.59 + page[2] * 0.11 < 0.4 ? 1 : 0,
          u_hill: [s.x, s.y, s.rise],
          u_page: page,
          u_line: read(color),
          u_index: read(indexColor),
        }
      },
    },
    [levels, scale, speed, thickness, intensity, glow, hill, color, indexColor]
  )

  // Still rings in CSS: what the server sends, and what stays when WebGL is missing.
  const faint = `color-mix(in oklab, ${color} ${Math.round(clamp(intensity) * 45)}%, transparent)`
  const still = [
    `repeating-radial-gradient(ellipse 60% 70% at 24% 30%, transparent 0 27px, ${faint} 27px 28px)`,
    `repeating-radial-gradient(ellipse 70% 60% at 82% 78%, transparent 0 33px, ${faint} 33px 34px)`,
  ].join(", ")

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: still }} />
      <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 -z-10 size-full", !supported && "hidden")} />
      {children}
    </div>
  )
}
