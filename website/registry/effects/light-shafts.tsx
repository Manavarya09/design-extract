"use client"

// designlang effects: Light shafts.
// Written for the library; no third-party code.
// Beams of light fall from a top corner or the top centre: broad shafts with
// finer rays inside them and a second, fainter set in another colour. They
// sway slowly and breathe, with dust drifting where the light is. On a dark
// page the light is added and glows; on a light page it is a tint. Falls
// back to a still CSS gradient where WebGL is not available.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type LightShaftsProps = {
  /** Where the light comes from. */
  origin?: "left" | "center" | "right"
  /** How many beams, 1 to 12. */
  beams?: number
  /** How wide the fan of beams opens, in degrees. */
  spread?: number
  /** How fast the beams sway and breathe. */
  speed?: number
  /** How strong the light is, 0 to 1. */
  intensity?: number
  /** Colour of the light. Any CSS colour. */
  color?: string
  /** Colour of the second, fainter set of beams. */
  secondColor?: string
  /** Show dust drifting in the beams. */
  motes?: boolean
  className?: string
  children?: React.ReactNode
}

const START = 9

const FRAGMENT = `
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_count;
uniform float u_spread;
uniform float u_intensity;
uniform float u_origin;
uniform float u_motes;
uniform float u_dark;
uniform vec3 u_color;
uniform vec3 u_second;
uniform vec3 u_ink;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float pick(float n) {
  return fract(sin(n * 127.1) * 43758.5453);
}

// Smooth noise along one line: the pattern of light across the fan.
float line(float x) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(pick(i), pick(i + 1.0), f);
}

// Broad beams, with finer rays inside them and a few thin bright ones.
float rays(float x, float t) {
  float wide = smoothstep(0.3, 0.7, line(x + t * 0.06) * 0.72 + 0.28 * line(x * 0.47 - t * 0.04 + 8.0));
  float mid = line(x * 3.1 + 11.0 - t * 0.09);
  float fine = line(x * 11.0 + 5.0 + t * 0.05);
  float thin = pow(line(x * 6.3 + 20.0 - t * 0.03), 6.0);
  return wide * (0.4 + 0.42 * mid + 0.3 * fine) + thin * 0.6 * (0.25 + wide);
}

// The second set: fewer, thinner.
float fewer(float x, float t) {
  float wide = smoothstep(0.42, 0.8, line(x + t * 0.06));
  float thin = pow(line(x * 5.1 + 20.0 - t * 0.03), 5.0);
  return wide * (0.5 + 0.5 * line(x * 4.3 + 2.0)) * 0.8 + thin * 0.7 * (0.25 + wide);
}

float dust(vec2 at, float cell, float t, float shift) {
  vec2 g = (at + vec2(t * 5.0, t * 7.0) * (1.0 + shift)) / cell;
  vec2 id = floor(g) + shift * 31.0;
  vec2 f = fract(g);
  float a = hash(id);
  float b = hash(id + 17.0);
  vec2 c = 0.25 + 0.5 * vec2(a, b) + 0.14 * vec2(sin(t * 0.6 + a * 6.283), cos(t * 0.5 + b * 6.283));
  float d = length(f - c) * cell;
  float size = 0.6 + 1.1 * hash(id + 5.0);
  float twinkle = 0.4 + 0.6 * sin(t * 1.1 + b * 6.283);
  return (1.0 - smoothstep(size * 0.3, size + 0.9, d)) * twinkle * step(0.45, hash(id + 9.0));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  float aspect = u_size.x / u_size.y;
  float t = u_phase;
  vec2 p = vec2(uv.x * aspect, 1.0 - uv.y);
  vec2 o = vec2((0.5 + 0.5 * u_origin) * aspect + u_origin * 0.08, -0.16);
  vec2 d = p - o;
  float r = length(d);
  float angle = atan(d.x, d.y);
  float centre = -u_origin * atan(aspect * 0.55, 1.1);

  // Place across the fan, -0.5 to 0.5, swaying a little more further down.
  float s = (angle - centre) / u_spread + 0.018 * sin(t * 0.27 + r * 1.3) + 0.01 * sin(t * 0.41 + 2.0);
  float inside = 1.0 - smoothstep(0.3, 0.58, abs(s));
  float x = s * u_count;
  float first = rays(x, t) * inside;
  float second = fewer(x * 0.83 + 37.0, t * 1.2 + 4.0) * inside;
  first = first * 0.8 + 0.2 * inside;
  float breath = 0.85 + 0.15 * sin(t * 0.5);

  float fall = exp(-r * 0.5) * smoothstep(0.0, 0.22, r);
  float source = exp(-r * 3.2) * inside;
  float a1 = (first * fall * 1.5 + source * 1.1) * breath;
  float a2 = second * sqrt(second) * fall * 1.1 * (1.0 - 0.4 * first);
  float core = pow(min(first, 1.0), 2.5) * fall * 0.9;

  float specks = (dust(gl_FragCoord.xy, 42.0, t, 0.0) + 0.7 * dust(gl_FragCoord.xy, 68.0, t, 1.0)) * u_motes;
  float speck = specks * min((first + second * 0.5) * fall * 2.4, 1.0) * (0.35 + 0.65 * u_intensity);
  float grain = (hash(gl_FragCoord.xy + 3.7) - 0.5) * 0.014;

  // Dark page: the light is added to the page. Light page: it tints it.
  vec3 glow = (u_color * a1 + u_second * a2 + mix(u_color, u_ink, 0.6) * core) * u_intensity * 1.7;
  glow += mix(u_second, u_ink, 0.5) * speck * 0.9;
  glow = clamp(glow + grain * step(0.01, a1 + a2), 0.0, 1.0);
  vec4 dark = vec4(glow, max(glow.r, max(glow.g, glow.b)));

  float t1 = clamp(a1 * u_intensity * 0.45, 0.0, 0.85);
  float t2 = clamp(a2 * u_intensity * 0.4, 0.0, 0.6);
  float t3 = clamp(speck * 0.7, 0.0, 1.0);
  float cover = clamp(t1 + t2 + t3 + grain * step(0.01, t1 + t2), 0.0, 1.0);
  vec4 light = vec4((u_color * t1 + u_second * t2 + u_color * t3) / max(t1 + t2 + t3, 0.0001) * cover, cover);

  gl_FragColor = mix(light, dark, u_dark);
}
`

export function LightShafts({
  origin = "left",
  beams = 6,
  spread = 60,
  speed = 1,
  intensity = 0.7,
  color = "var(--primary)",
  secondColor = "var(--ring)",
  motes = true,
  className,
  children,
}: LightShaftsProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // The motion's own clock, so a change of speed never makes the beams jump.
  const clock = React.useRef({ phase: START, last: 0 })
  const count = clamp(Math.round(beams), 1, 12)
  const fan = clamp(spread, 5, 140)
  const side = origin === "left" ? -1 : origin === "right" ? 1 : 0

  const supported = useShader(
    canvas,
    {
      fragment: FRAGMENT,
      // Light this soft does not need every pixel: drawn small and scaled up.
      maxDpr: 0.75,
      stillAt: START,
      uniforms(read) {
        const c = clock.current
        const now = performance.now()
        const delta = c.last ? Math.min((now - c.last) / 1000, 0.064) : 0
        c.last = now
        if (reduced) c.phase = START
        else c.phase += delta * speed
        const page = read("var(--background)")
        const ink = read("var(--foreground)")
        const light = (v: number[]) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
        return {
          u_phase: c.phase,
          u_count: count * 0.5 + 0.5,
          u_spread: (fan * Math.PI) / 180,
          u_intensity: clamp(intensity),
          u_origin: side,
          u_motes: motes ? 1 : 0,
          u_dark: light(page) < light(ink) ? 1 : 0,
          u_color: read(color),
          u_second: read(secondColor),
          u_ink: ink,
        }
      },
    },
    [origin, beams, spread, speed, intensity, color, secondColor, motes]
  )

  // Without WebGL: the same fan as a still conic gradient from the same point.
  let fallback: React.CSSProperties | undefined
  if (!supported) {
    const at = `${side < 0 ? "-4%" : side > 0 ? "104%" : "50%"} -18%`
    const aim = 180 + side * 42
    const stops: string[] = []
    for (let i = 0; i < count; i++) {
      const mid = aim - fan / 2 + ((i + 0.5) / count) * fan
      const half = (fan / count) * (i % 2 ? 0.42 : 0.3)
      const strength = Math.round(clamp(intensity) * (i % 3 === 0 ? 42 : 30))
      stops.push(
        `transparent ${(mid - half).toFixed(1)}deg`,
        `color-mix(in oklab, ${color} ${strength}%, transparent) ${mid.toFixed(1)}deg`,
        `transparent ${(mid + half).toFixed(1)}deg`
      )
    }
    const mask = `radial-gradient(circle at ${at}, var(--background) 10%, transparent 85%)`
    fallback = {
      backgroundImage: `conic-gradient(from 0deg at ${at}, ${stops.join(", ")})`,
      maskImage: mask,
      WebkitMaskImage: mask,
    }
  }

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      {fallback ? <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={fallback} /> : null}
      <canvas ref={canvas} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 -z-10 size-full", !supported && "hidden")} />
      {children}
    </div>
  )
}
