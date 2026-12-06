"use client"

// designlang effects: Ink bloom.
// Written for the library; no third-party code.
// Two inks dropped into still water: slow plumes that curl, fold and thin
// into wisps, with the page showing through between them. The inks keep to
// themselves where they meet, thin ink glows at its edge, and the pointer
// stirs the water around it. Falls back to still CSS gradients without WebGL.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type InkBloomProps = {
  /** How fast the ink moves. 1 is a slow unfurl. */
  speed?: number
  /** Size of the plumes. 1 puts three or four across a hero. */
  scale?: number
  /** How much of the page the ink covers, 0 to 1. */
  density?: number
  /** How hard the plumes curl and fold, 0 to 2. */
  curl?: number
  /** First ink. Any CSS colour. */
  color?: string
  /** Second ink. */
  secondColor?: string
  /** Light at the thin edges of the ink, 0 to 1. */
  glow?: number
  /** Whether the pointer stirs the ink. */
  stir?: boolean
  className?: string
  children?: React.ReactNode
}

// The moment the still picture shows, and where the motion starts from.
const START = 31

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_scale;
uniform float u_density;
uniform float u_curl;
uniform float u_glow;
uniform float u_stir;
uniform vec2 u_at;
uniform vec3 u_page;
uniform vec3 u_first;
uniform vec3 u_second;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float s = 0.5 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 11.7;
  s += 0.3 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 11.7;
  return s + 0.2 * noise(p);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  float aspect = u_size.x / u_size.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float t = u_phase;

  // The pointer turns the water around itself, most at the middle.
  vec2 m = vec2((u_at.x - 0.5) * aspect, u_at.y - 0.5);
  vec2 d = p - m;
  float turn = u_stir * 2.6 * exp(-dot(d, d) * 9.0);
  float ct = cos(turn);
  float st = sin(turn);
  p = m + vec2(ct * d.x - st * d.y, st * d.x + ct * d.y);

  // The water: each pass bends the page by the pass before it, turned a
  // little each time, which is what makes a plume curl over and fold.
  vec2 s = p * 2.1 / u_scale + vec2(0.015 * t, 0.03 * t);
  vec2 w = s;
  for (int i = 1; i < 6; i++) {
    float fi = float(i);
    w += u_curl * (0.62 / fi) * vec2(
      sin(fi * 1.7 * w.y + t * 0.11 * (1.0 + 0.3 * fi) + fi * 1.9),
      cos(fi * 1.5 * w.x - t * 0.09 * (1.0 + 0.2 * fi) + fi * 2.7));
    w = mat2(0.955, 0.296, -0.296, 0.955) * w;
  }

  // The ink is carried by the water.
  float f = fbm(w * 0.9 + vec2(3.1, 7.7));
  float cut = mix(0.74, 0.36, u_density);
  float ink = smoothstep(cut, cut + 0.24, f);

  // Which ink. A thin strip of clear water is left where the two meet.
  float g = noise(w * 0.8 + vec2(41.3, 17.9) + 0.02 * t) - 0.5 + 0.12 * sin(w.x * 1.1 - w.y * 0.7 + 1.0);
  float which = smoothstep(-0.01, 0.01, g);
  ink *= mix(0.04, 1.0, smoothstep(0.004, 0.06, abs(g)));

  // Layers inside the plume, following its own folds.
  float strands = 0.5 + 0.5 * sin(f * 84.0 + w.x * 1.3 + g * 9.0);
  strands = strands * strands * (3.0 - 2.0 * strands);
  float core = smoothstep(cut, cut + 0.5, f);
  float body = pow(ink, 1.4) * (0.42 + 0.72 * core) * mix(1.0, 0.45 + 0.7 * strands, 0.45);
  float thin = 4.0 * ink * (1.0 - ink);
  float rim = thin * thin * (0.45 + 0.55 * strands);

  // A fainter, softer layer further down in the water.
  float deep = noise(w * 0.45 + vec2(9.4, 2.2)) * 0.65 + noise(w * 1.1 + vec2(1.2, 30.5)) * 0.35;
  deep = smoothstep(cut - 0.08, cut + 0.3, deep) * (1.0 - ink);
  float deepWhich = smoothstep(-0.15, 0.15, g + 0.1);

  vec3 tone = mix(u_first, u_second, which);
  vec3 under = mix(u_first, u_second, deepWhich);
  float lum = dot(u_page, vec3(0.299, 0.587, 0.114));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  // On a dark page ink is light added to the page; on a light page it is
  // pigment taken out of it.
  vec3 lit = under * deep * 0.2 + tone * (body * 0.92 + thin * 0.16) + (tone * 0.75 + 0.25) * rim * u_glow * 0.85;
  vec3 onDark = 1.0 - (1.0 - u_page) * (1.0 - clamp(lit, 0.0, 1.0));
  vec3 pigment = tone * tone * (0.55 + 0.45 * tone);
  float held = clamp(body * 0.8 + thin * 0.12 + rim * u_glow * 0.3, 0.0, 1.0);
  vec3 onLight = u_page * mix(vec3(1.0), under, deep * 0.3) * mix(vec3(1.0), pigment, held);
  vec3 col = mix(onLight, onDark, dark);

  col += (hash(gl_FragCoord.xy + floor(u_time * 24.0) * 5.17) - 0.5) * 0.014;
  gl_FragColor = vec4(col, 1.0);
}
`

export function InkBloom({
  speed = 1,
  scale = 1,
  density = 0.55,
  curl = 1,
  color = "var(--primary)",
  secondColor = "var(--ring)",
  glow = 0.7,
  stir = true,
  className,
  children,
}: InkBloomProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // The motion's own clock, so a change of speed never makes the picture jump,
  // and the eased pointer.
  const state = React.useRef({ phase: START, last: 0, x: 0.5, y: 0.5, pull: 0, toX: 0.5, toY: 0.5, inside: false })

  React.useEffect(() => {
    if (reduced || !stir) return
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
  }, [reduced, stir])

  const supported = useShader(
    canvas,
    {
      fragment: FRAGMENT,
      maxDpr: 0.75,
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
          s.phase += delta * speed
          const k = 1 - Math.exp(-delta * 4)
          if (s.pull < 0.02 && s.inside) {
            s.x = s.toX
            s.y = s.toY
          }
          s.x += (s.toX - s.x) * k
          s.y += (s.toY - s.y) * k
          s.pull += ((s.inside && stir ? 1 : 0) - s.pull) * (1 - Math.exp(-delta * 2.2))
        }
        return {
          u_phase: s.phase,
          u_scale: clamp(scale, 0.3, 4),
          u_density: clamp(density),
          u_curl: clamp(curl, 0, 2),
          u_glow: clamp(glow),
          u_stir: s.pull,
          u_at: [s.x, s.y],
          u_page: read("var(--background)"),
          u_first: read(color),
          u_second: read(secondColor),
        }
      },
    },
    [speed, scale, density, curl, color, secondColor, glow, stir]
  )

  // The same inks as still CSS gradients: what the server sends, and what
  // stays when WebGL is missing.
  const strong = `${Math.round(30 + clamp(density) * 50)}%`
  const reach = Math.round(clamp(scale, 0.3, 4) * 46)
  const still = [
    `radial-gradient(${reach}% ${reach + 16}% at 16% 26%, color-mix(in oklab, ${color} ${strong}, transparent), transparent 70%)`,
    `radial-gradient(${reach + 8}% ${reach}% at 82% 78%, color-mix(in oklab, ${color} ${strong}, transparent), transparent 72%)`,
    `radial-gradient(${reach - 6}% ${reach + 10}% at 78% 16%, color-mix(in oklab, ${secondColor} ${strong}, transparent), transparent 68%)`,
    `radial-gradient(${reach}% ${reach - 4}% at 24% 88%, color-mix(in oklab, ${secondColor} ${strong}, transparent), transparent 68%)`,
  ].join(", ")

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: still }} />
      <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 -z-10 size-full", !supported && "hidden")} />
      {children}
    </div>
  )
}
