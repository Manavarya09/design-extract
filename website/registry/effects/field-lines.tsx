"use client"

// designlang effects: Field lines.
// Written for the library; no third-party code.
// Thousands of fine streaks that line up with a field, like iron filings
// around magnets. Two or three poles orbit slowly and one follows the pointer;
// each pixel walks a short way along the field in both directions and
// averages a grain as it goes, which smears the grain into strokes. The
// strokes run from one colour in the weak field to another near the poles,
// and each pole has a soft bloom. Falls back to a still CSS gradient without
// WebGL.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type FieldLinesProps = {
  /** How many poles: 2 or 3. */
  poles?: 2 | 3
  /** Length of a streak, in pixels. */
  streak?: number
  /** How fine the streaks are, 0 (broad) to 1 (hair fine). */
  fineness?: number
  /** How fast the poles orbit. 1 is slow; 0 holds them still. */
  speed?: number
  /** Strength of the bloom at each pole, 0 to 1.5. */
  glow?: number
  /** Colour of the streaks in the weak field. Any CSS colour. */
  color?: string
  /** Colour near the poles. */
  poleColor?: string
  /** Whether one pole follows the pointer while it is over the canvas. */
  pointerPole?: boolean
  /** How much the streaks dim behind the centre, where words go, 0 to 1. */
  calm?: number
  className?: string
  children?: React.ReactNode
}

// The moment the still picture shows, and where the motion starts from.
const START = 148

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_reach;
uniform float u_grain;
uniform float u_glow;
uniform float u_third;
uniform float u_calm;
uniform vec2 u_a;
uniform vec2 u_b;
uniform vec2 u_c;
uniform vec3 u_page;
uniform vec3 u_low;
uniform vec3 u_high;
uniform vec3 u_ink;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1173));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

// The grain the strokes are smeared from: one value per small square. The
// walk along the field does the smoothing.
float grain(vec2 p) {
  return hash(floor(p));
}

// The field at a point, in pixels: out of the first pole, into the second,
// out of the third.
vec2 field(vec2 x) {
  vec2 a = x - u_a;
  vec2 b = x - u_b;
  vec2 c = x - u_c;
  float soft = u_size.y * u_size.y * 0.0004;
  return a / (dot(a, a) + soft) - b / (dot(b, b) + soft) + u_third * c / (dot(c, c) + soft);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 here = field(frag);

  // Walk the field both ways from this pixel, weighting the near end more,
  // so each bright grain becomes a stroke that tapers at both ends. The path
  // is a short curve: the direction here, bending toward the direction found
  // at each end, which follows the field closely over so short a reach.
  vec2 d0 = normalize(here);
  vec2 d1 = normalize(field(frag + d0 * u_reach)) - d0;
  vec2 d2 = normalize(field(frag - d0 * u_reach)) - d0;
  // Each sample is nudged by under half a grain, a different way each time,
  // so the square edges of the grain average out into soft strokes.
  vec2 nudge = (vec2(hash(frag + 3.7), hash(frag.yx + 9.1)) - 0.5) * 0.7;
  vec2 turned = vec2(-nudge.y, nudge.x);
  float sum = grain(frag / u_grain);
  float weight = 1.0;
  for (int i = 1; i <= 8; i++) {
    float k = float(i) / 8.0;
    float w = 1.0 - k * 0.86;
    float s = k * u_reach;
    vec2 fore = frag + (d0 + d1 * (0.5 * k)) * s;
    vec2 back = frag - (d0 + d2 * (0.5 * k)) * s;
    sum += w * (grain(fore / u_grain + nudge) + grain(back / u_grain - nudge));
    weight += 2.0 * w;
    nudge = turned;
    turned = vec2(-nudge.y, nudge.x);
  }
  float v = sum / weight;
  float stroke = smoothstep(0.505, 0.635, v);
  stroke = stroke * 0.85 + 0.22 * smoothstep(0.45, 0.56, v);

  // Field strength, on a scale that still tells weak from weaker.
  float mag = length(here) * u_size.y;
  float tone = clamp(log(mag * 0.8 + 0.0001) / 2.3, 0.0, 1.0);

  vec2 centred = (frag - 0.5 * u_size) / u_size.y;
  float quiet = 1.0 - u_calm * exp(-(centred.x * centred.x / 0.5 + centred.y * centred.y / 0.11));
  float edge = 1.0 - 0.35 * dot(centred, centred);

  vec2 da = (frag - u_a) / u_size.y;
  vec2 db = (frag - u_b) / u_size.y;
  vec2 dc = (frag - u_c) / u_size.y;
  float ra = dot(da, da);
  float rb = dot(db, db);
  float rc = dot(dc, dc);
  float bloom = exp(-ra * 170.0) + exp(-rb * 170.0) + u_third * exp(-rc * 170.0);
  float haze = 0.012 / (ra + 0.02) + 0.012 / (rb + 0.02) + u_third * 0.012 / (rc + 0.02);
  float core = exp(-ra * 2600.0) + exp(-rb * 2600.0) + u_third * exp(-rc * 2600.0);

  float lum = dot(u_page, vec3(0.2126, 0.7152, 0.0722));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  float run = smoothstep(0.42, 0.88, tone);
  vec3 tint = mix(u_low, u_high, run);
  // Keep the middle of the run from going grey.
  tint = mix(vec3(dot(tint, vec3(0.2126, 0.7152, 0.0722))), tint, 1.0 + 1.3 * run * (1.0 - run));
  float amount = stroke * (0.4 + 0.75 * tone) * quiet * edge;

  vec3 lit = u_page + tint * amount * 0.95;
  lit += u_low * haze * 0.35 * u_glow * quiet;
  lit += u_high * bloom * 0.4 * u_glow;
  lit += u_ink * core * 0.6 * min(u_glow, 1.0);

  vec3 inked = mix(u_page, tint, clamp(amount * 0.9, 0.0, 1.0));
  inked = mix(inked, u_high, clamp((bloom * 0.7 + core) * u_glow, 0.0, 1.0));

  vec3 col = mix(inked, lit, dark);
  col += (hash(frag + 17.0) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}
`

export function FieldLines({
  poles = 3,
  streak = 34,
  fineness = 0.6,
  speed = 1,
  glow = 1,
  color = "var(--primary)",
  poleColor = "var(--ring)",
  pointerPole = true,
  calm = 0.5,
  className,
  children,
}: FieldLinesProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // The orbit's own clock, so a change of speed never makes the poles jump,
  // and the eased pointer (as a share of the canvas, y up).
  const state = React.useRef({ phase: START, last: 0, x: 0.5, y: 0.5, toX: 0.5, toY: 0.5, follow: 0, inside: false })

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
          s.follow = 0
        } else {
          s.phase += delta * speed
          if (s.follow < 0.02 && s.inside) {
            s.x = s.toX
            s.y = s.toY
          }
          const k = 1 - Math.exp(-delta * 6)
          s.x += (s.toX - s.x) * k
          s.y += (s.toY - s.y) * k
          s.follow += ((s.inside && pointerPole ? 1 : 0) - s.follow) * (1 - Math.exp(-delta * 3))
        }
        // Slow, uneven orbits around the middle of the frame.
        const t = s.phase
        const ease = s.follow * s.follow * (3 - 2 * s.follow)
        const ax = 0.5 + 0.3 * Math.cos(t * 0.21) + 0.05 * Math.sin(t * 0.53)
        const ay = 0.5 + 0.27 * Math.sin(t * 0.26 + 0.4)
        const bx = 0.5 + 0.31 * Math.cos(t * 0.17 + 3.3)
        const by = 0.5 + 0.26 * Math.sin(t * 0.23 + 3.0) + 0.05 * Math.cos(t * 0.47)
        const cx = 0.5 + 0.36 * Math.sin(t * 0.13 + 1.2)
        const cy = 0.5 + 0.3 * Math.cos(t * 0.19 + 5.1)
        const fine = clamp(fineness)
        return {
          u_reach: (clamp(streak, 6, 90) * dpr) / 2,
          u_grain: (3.6 - 2.4 * fine) * dpr,
          u_glow: clamp(glow, 0, 1.5),
          u_third: poles === 3 ? 1 : 0,
          u_calm: clamp(calm),
          u_a: [(ax + (s.x - ax) * ease) * width, (ay + (s.y - ay) * ease) * height],
          u_b: [bx * width, by * height],
          u_c: [cx * width, cy * height],
          u_page: read("var(--background)"),
          u_low: read(color),
          u_high: read(poleColor),
          u_ink: read("var(--foreground)"),
        }
      },
    },
    [poles, streak, fineness, speed, glow, color, poleColor, pointerPole, calm]
  )

  // Without WebGL: a still bloom where two poles would be.
  const strength = Math.round(clamp(glow, 0, 1.5) * 34)
  const fallback = {
    backgroundImage: [
      `radial-gradient(30% 38% at 26% 34%, color-mix(in oklab, ${poleColor} ${strength}%, transparent), transparent 70%)`,
      `radial-gradient(30% 38% at 74% 66%, color-mix(in oklab, ${poleColor} ${strength}%, transparent), transparent 70%)`,
      `repeating-linear-gradient(118deg, color-mix(in oklab, ${color} 26%, transparent) 0 1px, transparent 1px 7px)`,
    ].join(", "),
  }

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      {!supported && <div aria-hidden="true" className="absolute inset-0 -z-10" style={fallback} />}
      <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 -z-10 size-full", !supported && "hidden")} />
      {children}
    </div>
  )
}
