"use client"

// designlang effects: Halftone tide.
// Written for the library; no third-party code.
// A print-style halftone background: a turned grid of round dots whose size
// follows slow bands of light crossing the frame, so the dots swell into
// near-solid colour at the crest and shrink to pinpoints in the troughs.
// The dot colour runs from one theme colour to another, the pointer raises a
// local swell, and a second screen can be laid over the first like a second
// printing plate. Falls back to a still CSS gradient without WebGL.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type HalftoneTideProps = {
  /** Distance between dot centres, in pixels. */
  pitch?: number
  /** Angle of the dot grid, in degrees. */
  angle?: number
  /** Size of the bands of light. 1 puts two or three across a hero. */
  waveScale?: number
  /** How fast the light moves. 1 is a slow tide; 0 holds it still. */
  speed?: number
  /** How hard the light and dark separate. 1 is soft, 2 is stark. */
  contrast?: number
  /** Dot colour in the shadows. Any CSS colour. */
  color?: string
  /** Dot colour at the crest. */
  crestColor?: string
  /** 1 for a single screen, 2 for a second plate at another angle. */
  screens?: 1 | 2
  /** Whether the pointer raises a swell under it. */
  pointerSwell?: boolean
  /** How much the dots shrink behind the centre, where words go, 0 to 1. */
  calm?: number
  className?: string
  children?: React.ReactNode
}

// The moment the still picture shows, and where the motion starts from.
const START = 14

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_pitch;
uniform float u_angle;
uniform float u_wave;
uniform float u_contrast;
uniform float u_screens;
uniform float u_swell;
uniform float u_calm;
uniform vec2 u_at;
uniform vec3 u_page;
uniform vec3 u_low;
uniform vec3 u_high;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1173));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

// The light: broad bands that bend as they cross, 0 in the trough, 1 at the crest.
float tide(vec2 frag) {
  vec2 p = (frag - 0.5 * u_size) / u_size.y;
  vec2 q = p / u_wave;
  float t = u_phase;
  q += 0.24 * vec2(sin(q.y * 2.3 + t * 0.21), cos(q.x * 1.9 - t * 0.17));
  float v = 0.58 * sin(q.x * 4.3 + q.y * 2.5 - t * 0.55)
          + 0.27 * sin(-q.x * 1.7 + q.y * 5.4 + t * 0.36 + 1.7)
          + 0.15 * sin(length(q - vec2(0.5, -0.35)) * 8.0 - t * 0.62);
  v = clamp(0.5 + 0.5 * v * u_contrast, 0.0, 1.0);
  v = v * v * (3.0 - 2.0 * v);
  v = pow(v, 1.9);
  vec2 d = (frag - u_at) / u_size.y;
  v += u_swell * 0.62 * exp(-dot(d, d) * 22.0);
  v *= 1.0 - u_calm * exp(-(p.x * p.x / 0.5 + p.y * p.y / 0.11));
  return clamp(v, 0.0, 1.0);
}

// One screen of dots: how much of the pixel the nearest dot covers. The
// light changes slowly next to the dot pitch, so every dot near a pixel has
// the size the light gives at that pixel, and the nearest one decides.
float plate(vec2 frag, float angle, vec2 nudge, float v) {
  float c = cos(angle);
  float s = sin(angle);
  vec2 rel = (frag - 0.5 * u_size) / u_pitch;
  vec2 g = vec2(c * rel.x + s * rel.y, -s * rel.x + c * rel.y) + nudge;
  vec2 local = fract(g) - 0.5;
  float radius = (0.04 + 0.545 * pow(v, 0.78)) * step(0.004, v);
  return clamp(0.5 - (length(local) - radius) * u_pitch, 0.0, 1.0);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float lum = dot(u_page, vec3(0.2126, 0.7152, 0.0722));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);
  float glow = tide(frag);

  // A breath of colour under the dots, so the troughs are not flat.
  vec3 col = mix(u_page, u_low, 0.05 + 0.07 * glow * dark);

  float one = plate(frag, u_angle, vec2(0.0), glow);
  if (u_screens < 1.5) {
    float k = smoothstep(0.5, 0.95, glow);
    vec3 ink = mix(u_low, u_high, k);
    // Keep the middle of the run from going grey.
    ink = mix(vec3(dot(ink, vec3(0.2126, 0.7152, 0.0722))), ink, 1.0 + 1.2 * k * (1.0 - k));
    col = mix(col, ink, one);
  } else {
    float two = plate(frag, u_angle + 0.5236, vec2(0.37, 0.19), smoothstep(0.35, 1.0, glow));
    col = mix(col, u_low, one * 0.92);
    vec3 lit = mix(col, u_high, two * 0.94);
    vec3 inked = col * mix(vec3(1.0), u_high, two);
    col = mix(inked, lit, dark);
  }

  // On a dark page the crest gives off a little light of its own.
  col += dark * mix(u_low, u_high, glow) * glow * glow * 0.09;

  col += (hash(frag) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}
`

export function HalftoneTide({
  pitch = 14,
  angle = 28,
  waveScale = 1,
  speed = 1,
  contrast = 1.1,
  color = "var(--primary)",
  crestColor = "var(--ring)",
  screens = 1,
  pointerSwell = true,
  calm = 0.5,
  className,
  children,
}: HalftoneTideProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // The tide's own clock, so a change of speed never makes it jump, and the
  // eased pointer (as a share of the canvas, y up).
  const state = React.useRef({ phase: START, last: 0, x: 0.5, y: 0.5, toX: 0.5, toY: 0.5, swell: 0, inside: false })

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
      maxDpr: 1.5,
      stillAt: START,
      uniforms(read) {
        const s = state.current
        const el = canvas.current
        const width = el?.width || 1
        const height = el?.height || 1
        const dpr = el && el.clientWidth ? width / el.clientWidth : 1
        const now = performance.now()
        const delta = s.last ? Math.min((now - s.last) / 1000, 0.064) : 0
        s.last = now
        if (reduced) {
          s.phase = START
          s.swell = 0
        } else {
          s.phase += delta * speed * 1.5
          if (s.swell < 0.02 && s.inside) {
            s.x = s.toX
            s.y = s.toY
          }
          const k = 1 - Math.exp(-delta * 7)
          s.x += (s.toX - s.x) * k
          s.y += (s.toY - s.y) * k
          s.swell += ((s.inside && pointerSwell ? 1 : 0) - s.swell) * (1 - Math.exp(-delta * 3.5))
        }
        return {
          u_phase: s.phase,
          u_pitch: clamp(pitch, 5, 80) * dpr,
          u_angle: (angle * Math.PI) / 180,
          u_wave: clamp(waveScale, 0.25, 4),
          u_contrast: clamp(contrast, 0.3, 4),
          u_screens: screens === 2 ? 2 : 1,
          u_swell: s.swell,
          u_calm: clamp(calm),
          u_at: [s.x * width, s.y * height],
          u_page: read("var(--background)"),
          u_low: read(color),
          u_high: read(crestColor),
        }
      },
    },
    [pitch, angle, waveScale, speed, contrast, color, crestColor, screens, pointerSwell, calm]
  )

  // Without WebGL: the same two colours as a still band of light under a
  // plain CSS dot screen.
  const size = clamp(pitch, 5, 80)
  const fallback = {
    backgroundImage: [
      `radial-gradient(circle at center, var(--background) 0 28%, transparent 30%)`,
      `linear-gradient(${118 + angle}deg, color-mix(in oklab, ${color} 22%, transparent) 0%, ${color} 34%, ${crestColor} 52%, ${color} 70%, color-mix(in oklab, ${color} 22%, transparent) 100%)`,
    ].join(", "),
    backgroundSize: `${size}px ${size}px, 100% 100%`,
  }

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      {!supported && <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-70" style={fallback} />}
      <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 -z-10 size-full", !supported && "hidden")} />
      {children}
    </div>
  )
}
