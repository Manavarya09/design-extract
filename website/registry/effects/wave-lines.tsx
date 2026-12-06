"use client"

// designlang effects: Wave lines.
// Written for the library; no third-party code.
// A sheet of glowing horizontal lines, each a slow wave a little out of step
// with the one above, so the whole sheet ripples like cloth seen from the
// side. Crests take the second colour, the swell rises and settles on its
// own, and the pointer presses a soft dent that the lines bend around.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type WaveLinesProps = {
  /** How many lines are in the sheet. */
  count?: number
  /** Height of the waves, in pixels. */
  amplitude?: number
  /** Length of one wave, in pixels. */
  wavelength?: number
  /** How fast the waves travel: 0 holds them still. */
  speed?: number
  /** Line thickness, in pixels. */
  thickness?: number
  /** Lines sit closer together toward the top: 0 is evenly spaced, 1 is a steep view. */
  perspective?: number
  /** How far the pointer's dent reaches, in pixels. */
  reach?: number
  /** How far the lines bend away from the pointer, in pixels. 0 turns it off. */
  press?: number
  /** Strength of the lines and their glow, 0 to 1. Lower it behind long text. */
  intensity?: number
  /** Fade the lines out toward the top and bottom edges. */
  fade?: boolean
  /** Colour of the lines. Any CSS colour. */
  color?: string
  /** Colour the lines take on the crests of the waves. */
  crestColor?: string
  className?: string
  children?: React.ReactNode
}

// The moment the still picture shows, and where the motion starts from.
const START = 9

const FRAGMENT = `
uniform vec2 u_size;
uniform float u_dpr;
uniform float u_phase;
uniform float u_count;
uniform float u_amp;
uniform float u_turn;
uniform float u_thick;
uniform float u_bend;
uniform float u_intensity;
uniform float u_fade;
uniform float u_dark;
uniform vec4 u_dent;
uniform vec3 u_page;
uniform vec3 u_line;
uniform vec3 u_crest;

// The sheet is treated as a continuous surface: every pixel is asked which
// line number (a fraction) passes through it, and lines are drawn where that
// number is whole. Finding it takes two rounds, because how far a line has
// moved depends on which line it is.

// How high the wave of line number i is at this x, from -1 to 1.
float wave(float i, float x) {
  float shift = i * 0.42;
  return sin(x * u_turn - u_phase * 1.1 + shift) * 0.72 + sin(x * u_turn * 2.3 + u_phase * 0.6 + shift * 1.7) * 0.28;
}

// The line number resting at height y.
float resting(float y, float height) {
  float rel = max((y / height - 0.03) / 0.94, -0.05);
  float c = u_bend;
  return (u_count - 1.0) * (sqrt(max((1.0 - c) * (1.0 - c) + 4.0 * c * rel, 0.0)) - (1.0 - c)) / (2.0 * c);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y) / u_dpr;
  float height = u_size.y / u_dpr;
  float last = u_count - 1.0;
  // The pointer's dent pushes the sheet away from itself, up and down.
  vec2 d = p - u_dent.xy;
  float y = p.y - (d.y / u_dent.z) * exp(-2.0 * dot(d, d) / (u_dent.z * u_dent.z)) * u_dent.w;

  float first = resting(y, height);
  float far = clamp(first / last, 0.0, 1.0);
  // Far lines (toward the top) sit closer together and move less, in step with
  // their spacing; the swell rises and settles across the sheet.
  float swell = 0.3 + 0.7 * (0.5 + 0.5 * sin(p.x * 0.0027 + u_phase * 0.23 + first * 0.29));
  float reach = u_amp * swell * min(1.0, (1.0 - u_bend) + 2.0 * u_bend * far);
  float second = resting(y - reach * wave(first, p.x), height);
  float lifted = wave(second, p.x);
  float v = resting(y - reach * lifted, height);

  float n = floor(v + 0.5);
  float along = clamp(v / last, 0.0, 1.0);
  float spread = (1.0 - u_bend) + 2.0 * u_bend * along;
  float depth = min(1.0, spread);
  float dist = abs(v - n) * height * 0.94 * spread / last;
  float inside = step(-0.5, v) * step(v, last + 0.5);
  float edge = mix(1.0, smoothstep(0.0, 0.26, min(along, 1.0 - along)), u_fade);
  float strength = inside * edge * (0.4 + 0.6 * depth);
  float half_width = u_thick * (0.3 + 0.35 * depth);
  float soft = 0.7 / u_dpr;
  float line = 1.0 - smoothstep(half_width - soft, half_width + soft, dist);
  // Nearer lines carry a wider halo, which is most of the sense of depth.
  float fall = dist / (1.0 + 4.5 * depth);
  float halo = 0.36 / (1.0 + fall * fall) * smoothstep(0.5, 0.25, abs(v - n)) * mix(0.45, 1.0, u_dark);
  // Crests are up the page, so a negative wave is a high point.
  float lift = smoothstep(0.1, 0.95, -lifted * swell * 1.5);
  vec3 ink = mix(u_line, u_crest, lift);
  float a = (line + halo * (0.6 + 0.8 * lift)) * strength * u_intensity;
  vec3 lit = u_page + ink * a;
  vec3 inked = mix(u_page, ink, clamp(a, 0.0, 1.0));
  gl_FragColor = vec4(mix(inked, lit, u_dark), 1.0);
}
`

export function WaveLines({
  count = 18,
  amplitude = 16,
  wavelength = 360,
  speed = 1,
  thickness = 1.4,
  perspective = 0.4,
  reach = 150,
  press = 26,
  intensity = 0.85,
  fade = true,
  color = "var(--primary)",
  crestColor = "var(--ring)",
  className,
  children,
}: WaveLinesProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // The motion's own clock, so a change of speed never makes the sheet jump,
  // and the dent, which follows the pointer with a little lag.
  const state = React.useRef({ phase: START, last: 0, x: 0, y: 0, strength: 0, toX: 0, toY: 0, inside: false })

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

  const lines = clamp(Math.round(count), 2, 60)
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
          s.strength = 0
        } else {
          s.phase += delta * speed
          if (s.inside && s.strength < 0.02) {
            s.x = s.toX
            s.y = s.toY
          }
          const k = 1 - Math.exp(-delta * 8)
          s.x += (s.toX - s.x) * k
          s.y += (s.toY - s.y) * k
          s.strength += ((s.inside ? 1 : 0) - s.strength) * (1 - Math.exp(-delta * 4))
        }
        const el = canvas.current
        const page = read("var(--background)")
        const span = Math.max(40, reach)
        return {
          u_dpr: el && el.clientWidth ? el.width / el.clientWidth : 1,
          u_phase: s.phase,
          u_count: lines,
          u_amp: Math.max(0, amplitude),
          u_turn: (Math.PI * 2) / Math.max(40, wavelength),
          u_thick: Math.max(0.3, thickness),
          u_bend: Math.max(0.001, clamp(perspective) * 0.9),
          u_intensity: clamp(intensity),
          u_fade: fade ? 1 : 0,
          u_dark: page[0] * 0.3 + page[1] * 0.59 + page[2] * 0.11 < 0.4 ? 1 : 0,
          // Capped so neighbouring lines never cross inside the dent.
          u_dent: [s.x, s.y, span, Math.min(Math.max(0, press), span * 0.6) * 3.3 * s.strength],
          u_page: page,
          u_line: read(color),
          u_crest: read(crestColor),
        }
      },
    },
    [lines, amplitude, wavelength, speed, thickness, perspective, reach, press, intensity, fade, color, crestColor]
  )

  // Straight lines in CSS: what the server sends, and what stays when WebGL is missing.
  const gap = (100 / lines).toFixed(3)
  const still = `repeating-linear-gradient(to bottom, transparent 0 calc(${gap}% - 1px), color-mix(in oklab, ${color} ${Math.round(clamp(intensity) * 50)}%, transparent) calc(${gap}% - 1px) ${gap}%)`

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: still }} />
      <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 -z-10 size-full", !supported && "hidden")} />
      {children}
    </div>
  )
}
