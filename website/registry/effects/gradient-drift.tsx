"use client"

// designlang effects: Gradient drift.
// Written for the library; no third-party code.
// A background of large, soft colour fields that drift and fold over each
// other like cloth, with fine bright creases along the folds. On a dark page
// the two colours glow; on a light page they tint. It bends gently toward the
// pointer, stays quieter behind the centre so text reads, and falls back to
// still CSS gradients where WebGL is not available.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type GradientDriftProps = {
  /** How fast the fields move. 1 is a slow drift. */
  speed?: number
  /** Size of the colour fields. 1 fills a hero with four or five of them. */
  scale?: number
  /** How far the colours stray from the page colour, 0 to 1. */
  intensity?: number
  /** First colour. Any CSS colour. */
  color?: string
  /** Second colour, folded into the first. */
  secondColor?: string
  /** Fine grain over the fields, 0 to 1. A little also stops banding. */
  grain?: number
  /** How much the fields bend toward the pointer, 0 to 1. */
  pointer?: number
  className?: string
  children?: React.ReactNode
}

// The moment the still picture shows, and where the motion starts from.
const START = 20

const FRAGMENT = `
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_scale;
uniform float u_intensity;
uniform float u_grain;
uniform float u_pull;
uniform float u_dark;
uniform vec2 u_at;
uniform vec3 u_page;
uniform vec3 u_first;
uniform vec3 u_second;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.5 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 17.0;
  v += 0.25 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.01 + 9.0;
  v += 0.125 * noise(p);
  return v / 0.875;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  float aspect = u_size.x / u_size.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float t = u_phase;

  // The pointer draws the nearby part of the picture toward itself.
  vec2 m = vec2((u_at.x - 0.5) * aspect, u_at.y - 0.5);
  vec2 toward = m - p;
  vec2 s = (p - toward * exp(-dot(toward, toward) * 3.5) * u_pull) / u_scale;

  // The plane is bent by slow noise, then the colour fields are read from the
  // bent plane, so they fold over each other like cloth instead of sliding.
  vec2 q = vec2(fbm(s * 1.1 + vec2(0.0, t * 0.12)), fbm(s * 1.1 + vec2(5.2, 1.3) - vec2(t * 0.1, 0.0)));
  vec2 w = s + 1.5 * (q - 0.5);
  float f = fbm(w * 1.25 + vec2(t * 0.05, -t * 0.04));
  float g = fbm(w * 0.9 + vec2(7.1, 3.3) + q * 0.8 - vec2(0.0, t * 0.03));
  // Value noise keeps to the middle of its range; spread it out.
  f = clamp((f - 0.5) * 2.1 + 0.5, 0.0, 1.0);
  g = clamp((g - 0.5) * 2.1 + 0.5, 0.0, 1.0);
  float a = smoothstep(0.45, 0.85, f);
  float b = (1.0 - 0.8 * a) * smoothstep(0.45, 0.8, g);

  // Fine bright creases that follow the folds.
  float band = f * 7.0 + q.x * 3.0;
  float crease = 1.0 - smoothstep(0.0, 0.07, abs(fract(band) - 0.5));
  crease *= smoothstep(0.05, 0.5, a + b) * (0.35 + 0.65 * noise(w * 3.0 + t * 0.1));
  // A soft sheen on one side of every fold, which is what gives it depth.
  float sheen = smoothstep(0.5, 1.0, fract(band + 0.5));

  // Quieter behind the middle, where the words usually are.
  float calm = 1.0 - 0.4 * exp(-(p.x * p.x / 0.5 + p.y * p.y / 0.12));
  float k = u_intensity * calm;

  vec3 edge = mix(u_second, u_first, smoothstep(0.1, 0.5, a));
  // On a dark page the colour is light added to it; on a light page it is a tint.
  vec3 glow = u_first * a * (0.35 + 0.65 * a) * 0.9 * k;
  glow += u_second * b * (0.3 + 0.7 * sheen) * (0.35 + 0.65 * g) * 0.85 * k;
  glow += u_first * sheen * a * 0.35 * k;
  glow += (edge + 0.15) * crease * 0.75 * k;
  vec3 lit = 1.0 - (1.0 - u_page) * (1.0 - clamp(glow, 0.0, 1.0));
  vec3 tint = mix(u_page, u_first, a * 0.62 * k);
  tint = mix(tint, u_second, b * 0.42 * k);
  tint = mix(tint, u_first, sheen * a * 0.18 * k);
  tint = mix(tint, edge, crease * 0.3 * k);
  vec3 col = mix(tint, lit, u_dark);

  float n = hash(gl_FragCoord.xy + floor(u_time * 20.0) * 7.0) - 0.5;
  col += n * (0.008 + u_grain * 0.1);
  gl_FragColor = vec4(col, 1.0);
}
`

export function GradientDrift({
  speed = 1,
  scale = 1,
  intensity = 0.8,
  color = "var(--primary)",
  secondColor = "var(--ring)",
  grain = 0.25,
  pointer = 0.5,
  className,
  children,
}: GradientDriftProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // The motion's own clock, so a change of speed never makes the picture jump,
  // and the eased pointer.
  const state = React.useRef({ phase: START, last: 0, x: 0.5, y: 0.5, pull: 0, toX: 0.5, toY: 0.5, inside: false })

  React.useEffect(() => {
    if (reduced) return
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
  }, [reduced])

  const supported = useShader(
    canvas,
    {
      fragment: FRAGMENT,
      // The picture is all soft shapes, so it is drawn small and scaled up.
      maxDpr: 0.6,
      stillAt: START,
      uniforms(read) {
        const s = state.current
        const now = performance.now()
        const delta = s.last ? Math.min((now - s.last) / 1000, 0.064) : 0
        s.last = now
        if (reduced) {
          s.phase = START
          s.pull = 0
        } else {
          s.phase += delta * speed * 1.6
          const k = 1 - Math.exp(-delta * 3)
          if (s.pull < 0.02 && s.inside) {
            s.x = s.toX
            s.y = s.toY
          }
          s.x += (s.toX - s.x) * k
          s.y += (s.toY - s.y) * k
          s.pull += ((s.inside ? 1 : 0) - s.pull) * (1 - Math.exp(-delta * 2.5))
        }
        const page = read("var(--background)")
        return {
          u_phase: s.phase,
          u_scale: clamp(scale, 0.3, 4),
          u_intensity: clamp(intensity),
          u_grain: clamp(grain),
          u_pull: s.pull * clamp(pointer) * 0.55,
          u_at: [s.x, s.y],
          u_page: page,
          u_dark: page[0] * 0.2126 + page[1] * 0.7152 + page[2] * 0.0722 < 0.4 ? 1 : 0,
          u_first: read(color),
          u_second: read(secondColor),
        }
      },
    },
    [speed, scale, intensity, color, secondColor, grain, pointer]
  )

  // The same colours as still CSS gradients: what the server sends, and what
  // stays when WebGL is missing.
  const strong = `${Math.round(clamp(intensity) * 62)}%`
  const soft = `${Math.round(clamp(intensity) * 48)}%`
  const reach = Math.round(clamp(scale, 0.3, 4) * 60)
  const still = [
    `radial-gradient(${reach}% ${reach + 10}% at 10% 18%, color-mix(in oklab, ${color} ${strong}, transparent), transparent 72%)`,
    `radial-gradient(${reach}% ${reach + 15}% at 86% 84%, color-mix(in oklab, ${color} ${strong}, transparent), transparent 72%)`,
    `radial-gradient(${reach - 5}% ${reach + 5}% at 88% 10%, color-mix(in oklab, ${secondColor} ${soft}, transparent), transparent 70%)`,
    `radial-gradient(${reach - 5}% ${reach + 5}% at 14% 92%, color-mix(in oklab, ${secondColor} ${soft}, transparent), transparent 70%)`,
  ].join(", ")

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: still }} />
      <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 -z-10 size-full", !supported && "hidden")} />
      {children}
    </div>
  )
}
