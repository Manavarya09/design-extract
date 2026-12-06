"use client"

// designlang effects: Water rings.
// Written for the library; no third-party code.
// A still, dark pool. A click or tap drops a set of rings that spread, thin
// and fade, lit on one side in the second colour; rings from several drops
// overlap, and the fine lines on the floor of the pool bend as each ring
// passes over them. Moving the pointer leaves small rings behind it, and
// when nobody touches it a drop falls on its own every couple of seconds.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, seeded, useReducedMotion, useShader } from "./lib/fx"

export type WaterRingsProps = {
  /** How fast a ring spreads at first, in pixels a second. */
  speed?: number
  /** Rings per drop. */
  rings?: number
  /** How wide the largest ring gets, in pixels. */
  maxRadius?: number
  /** Line width of a new ring, in pixels. It thins as the ring grows. */
  lineWidth?: number
  /** Seconds between drops that fall by themselves. 0 turns them off. */
  ambient?: number
  /** Flattens the rings, as if the surface were seen at an angle: 0 is from above. */
  tilt?: number
  /** Leave small rings behind the moving pointer. */
  trail?: boolean
  /** Fine lines on the floor of the pool, which the rings bend: 0 to 1. */
  floor?: number
  /** Colour of the rings. Any CSS colour. */
  color?: string
  /** Colour of the lit side of each ring. */
  lightColor?: string
  className?: string
  children?: React.ReactNode
}

type Drop = { x: number; y: number; born: number; scale: number }

// How many drops the shader draws at once.
const SLOTS = 6

const FRAGMENT = `
uniform vec2 u_size;
uniform float u_dpr;
uniform float u_rings;
uniform float u_flat;
uniform float u_floor;
uniform float u_dark;
uniform vec4 u_d[${SLOTS}];
uniform vec2 u_e[${SLOTS}];
uniform vec3 u_page;
uniform vec3 u_ring;
uniform vec3 u_light;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 lay(vec3 base, vec3 c, float a) {
  return mix(mix(base, c, clamp(a, 0.0, 1.0)), base + c * a, u_dark);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y) / u_dpr;
  vec3 glow = vec3(0.0);   // colour of the crests, summed over the drops
  float crest = 0.0;
  vec2 bend = vec2(0.0);   // how far the floor seems to move under the rings
  vec2 squash = vec2(1.0, 1.0 / u_flat);
  for (int n = 0; n < ${SLOTS}; n++) {
    // u_d: where the drop fell (x, y), one over the gap between its rings, and its strength now.
    // u_e: how far its front has travelled, and its line width as a share of the gap.
    vec4 d = u_d[n];
    vec2 e = u_e[n];
    vec2 v = (p - d.xy) * squash;
    float inv = inversesqrt(dot(v, v) + 0.01);
    vec2 away = v * inv;
    float x = (1.0 / inv - e.x) * d.z;
    float inside = clamp((x + u_rings - 0.4) * 5.0, 0.0, 1.0) * clamp((0.6 - x) * 5.0, 0.0, 1.0);
    float side = x - floor(x + 0.5);
    float off = abs(side);
    float line = clamp((e.y * 0.5 - off) * u_dpr * 0.8 / d.z + 0.5, 0.0, 1.0);
    float near = max(0.0, 1.0 - off / (e.y * 3.0 + 0.12));
    float halo = near * near * 0.5 + (1.0 - 2.0 * off) * (1.0 - 2.0 * off) * 0.12;
    // Light comes from the upper left: that side of each ring takes the second colour.
    float lit = clamp(dot(away, vec2(-0.55, -0.83)) * 0.9 + 0.35, 0.0, 1.0);
    float amount = (line + halo) * d.w * inside * (1.0 + 0.14 * x);
    // The water the rings have crossed stays a little brighter until it settles.
    float pool = clamp(1.0 - x, 0.0, 1.0) * d.w * 0.16;
    glow += mix(u_ring, u_light, lit * lit) * amount + u_ring * pool;
    crest += amount + pool;
    bend += away * side * (1.0 - 2.0 * off) * 4.0 * d.w * inside;
  }

  // The floor: fine slanted lines, seen through the water and bent by it.
  vec2 f = p + bend * 9.0;
  float stripe = abs(fract((f.x + f.y * 2.2) / 24.0) - 0.5) * 24.0;
  float hatch = (1.0 - smoothstep(0.2, 1.5, stripe)) * u_floor;
  vec3 col = lay(u_page, u_ring, hatch * (0.3 + 1.6 * length(bend)));
  glow *= 1.5;
  crest *= 1.5;
  col = mix(mix(col, glow / max(crest, 0.0001), clamp(crest, 0.0, 1.0)), col + glow, u_dark);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.008;
  gl_FragColor = vec4(col, 1.0);
}
`

export function WaterRings({
  speed = 140,
  rings = 4,
  maxRadius = 280,
  lineWidth = 2.4,
  ambient = 0.7,
  tilt = 0.4,
  trail = true,
  floor = 0.5,
  color = "var(--primary)",
  lightColor = "var(--ring)",
  className,
  children,
}: WaterRingsProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const state = React.useRef({
    drops: [] as Drop[],
    now: 0,
    last: 0,
    fallen: 0,
    nextFall: 0.25,
    lastX: 0,
    lastY: 0,
    wasInside: false,
  })
  const live = React.useRef({ trail })
  live.current.trail = trail

  // Presses and pointer moves are heard on the window, so the canvas can stay
  // out of the way of the links and fields on top of it.
  React.useEffect(() => {
    if (reduced) return
    const s = state.current
    const place = (event: PointerEvent) => {
      const box = canvas.current?.getBoundingClientRect()
      if (!box) return null
      const x = event.clientX - box.left
      const y = event.clientY - box.top
      return x >= 0 && y >= 0 && x <= box.width && y <= box.height ? { x, y } : null
    }
    const down = (event: PointerEvent) => {
      const at = place(event)
      if (at) s.drops.push({ ...at, born: s.now, scale: 1 })
    }
    const move = (event: PointerEvent) => {
      const at = place(event)
      if (at && s.wasInside && live.current.trail && Math.hypot(at.x - s.lastX, at.y - s.lastY) > 60) {
        s.drops.push({ ...at, born: s.now, scale: 0.28 })
        s.lastX = at.x
        s.lastY = at.y
      } else if (at && !s.wasInside) {
        s.lastX = at.x
        s.lastY = at.y
      }
      s.wasInside = !!at
    }
    window.addEventListener("pointerdown", down, { passive: true })
    window.addEventListener("pointermove", move, { passive: true })
    return () => {
      window.removeEventListener("pointerdown", down)
      window.removeEventListener("pointermove", move)
    }
  }, [reduced])

  const supported = useShader(
    canvas,
    {
      fragment: FRAGMENT,
      uniforms(read) {
        const s = state.current
        const el = canvas.current
        const width = el?.clientWidth || 1
        const height = el?.clientHeight || 1
        const pace = Math.max(10, speed)
        const longest = (2 * maxRadius) / pace
        const stamp = performance.now()
        const delta = s.last ? Math.min((stamp - s.last) / 1000, 0.064) : 0
        s.last = stamp
        let shown: Drop[]
        if (reduced) {
          // Reduced motion: a few drops caught part-way, and nothing moves.
          const random = seeded(61)
          s.now = 0
          shown = [0, 1, 2, 3].map(() => ({
            x: width * (0.1 + random() * 0.8),
            y: height * (0.14 + random() * 0.72),
            born: -(0.3 + random() * 0.35) * longest,
            scale: 0.7 + random() * 0.3,
          }))
        } else {
          s.now += delta
          // Drops that fall by themselves, placed by a seed taken from their
          // number, so the sequence is the same every load.
          if (ambient > 0 && s.fallen === 0) {
            // The first few are already under way, so the pool is never empty.
            for (const age of [0.55, 0.36, 0.2, 0.06]) {
              const random = seeded(311 + s.fallen * 97)
              s.drops.push({
                x: width * (0.1 + random() * 0.8),
                y: height * (0.14 + random() * 0.72),
                born: s.now - age * longest,
                scale: 0.65 + random() * 0.35,
              })
              s.fallen += 1
            }
          }
          if (ambient > 0 && s.now >= s.nextFall) {
            const random = seeded(311 + s.fallen * 97)
            s.drops.push({
              x: width * (0.1 + random() * 0.8),
              y: height * (0.14 + random() * 0.72),
              born: s.now,
              scale: 0.65 + random() * 0.35,
            })
            s.fallen += 1
            s.nextFall = s.now + Math.max(0.3, ambient)
          }
          s.drops = s.drops.filter((drop) => s.now - drop.born < longest * drop.scale)
          // Full drops come first; the small ones behind the pointer take what is left.
          const full = s.drops.filter((drop) => drop.scale > 0.5).slice(-(SLOTS - 1))
          const small = s.drops.filter((drop) => drop.scale <= 0.5).slice(-(SLOTS - full.length))
          shown = full.concat(small)
        }
        const page = read("var(--background)")
        const values: Record<string, number | number[]> = {
          u_dpr: el && el.clientWidth ? el.width / el.clientWidth : 1,
          u_rings: clamp(Math.round(rings), 1, 6),
          u_flat: 1 - clamp(tilt, 0, 0.85),
          u_floor: clamp(floor),
          u_dark: page[0] * 0.3 + page[1] * 0.59 + page[2] * 0.11 < 0.4 ? 1 : 0,
          u_page: page,
          u_ring: read(color),
          u_light: read(lightColor),
        }
        for (let n = 0; n < SLOTS; n++) {
          const drop = shown[n]
          if (!drop) {
            values[`u_d[${n}]`] = [0, 0, 1, 0]
            values[`u_e[${n}]`] = [0, 1]
            continue
          }
          // Everything that is the same across the drop is worked out here, once.
          const reach = Math.max(20, maxRadius) * drop.scale
          const q = clamp((s.now - drop.born) / (longest * drop.scale))
          // Fast at first, slowing to a stop, like a ripple running out of energy.
          const front = reach * (1 - (1 - q) * (1 - q))
          // The rings behind the front drift apart as they go, so each moves at its own speed.
          const gap = (9 + reach * 0.13) * (0.5 + 0.9 * q)
          const fade = Math.sqrt(1 - q) * (1 - q * q) * Math.min(1, q * 12) * (0.55 + 0.45 * drop.scale)
          values[`u_d[${n}]`] = [drop.x, drop.y, 1 / gap, fade]
          values[`u_e[${n}]`] = [front, Math.max(0.7, Math.max(0.4, lineWidth) * (1 - 0.6 * q)) / gap]
        }
        return values
      },
    },
    [speed, rings, maxRadius, lineWidth, ambient, tilt, floor, color, lightColor]
  )

  // Still rings in CSS: what the server sends, and what stays when WebGL is missing.
  const ink = `color-mix(in oklab, ${color} 55%, transparent)`
  const flat = Math.round((1 - clamp(tilt, 0, 0.85)) * 100)
  const ring = (x: number, y: number, r: number) =>
    `radial-gradient(ellipse ${r}px ${Math.round((r * flat) / 100)}px at ${x}% ${y}%, transparent calc(100% - 2px), ${ink} calc(100% - 1.5px), ${ink} calc(100% - 0.5px), transparent 100%)`
  const still = [ring(26, 34, 120), ring(26, 34, 84), ring(72, 62, 150), ring(72, 62, 108), ring(72, 62, 70)].join(", ")

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: still }} />
      {/* The canvas takes no pointer events, so controls on top still work. */}
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0 -z-10 size-full", !supported && "hidden")}
      />
      {children}
    </div>
  )
}
