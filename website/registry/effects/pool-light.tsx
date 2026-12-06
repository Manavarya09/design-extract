"use client"

// designlang effects: Pool light.
// Written for the library; no third-party code.
// The web of bright, wavering lines that sunlight draws on the floor of a
// swimming pool. Three bent wave trains are summed and the line where they
// cancel is lit, so thin filaments braid, part and rejoin as the phases
// slide; a fainter, larger web sits underneath for depth and the pointer
// sends a ripple through it. Falls back to a still CSS gradient without WebGL.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type PoolLightProps = {
  /** Size of the cells in the web. 1 puts four or five down a hero. */
  scale?: number
  /** How fast the water moves. 1 is a calm pool; 0 holds it still. */
  speed?: number
  /** How thin the filaments are, 0 (soft) to 1 (hair fine). */
  sharpness?: number
  /** How strong the light is, 0 to 1.5. */
  brightness?: number
  /** Colour of the dimmer web. Any CSS colour. */
  color?: string
  /** Colour of the brightest lines and crossings. */
  crestColor?: string
  /** Show the fainter, larger web underneath. */
  depth?: boolean
  /** Whether the pointer sends a ripple through the web. */
  pointerRipple?: boolean
  /** How much the light dims behind the centre, where words go, 0 to 1. */
  calm?: number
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
uniform float u_thin;
uniform float u_bright;
uniform float u_depth;
uniform float u_ripple;
uniform float u_calm;
uniform vec2 u_at;
uniform vec3 u_page;
uniform vec3 u_low;
uniform vec3 u_high;
uniform vec3 u_ink;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1173));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

// Three wave trains a third of a turn apart. Where they sum to minus one the
// crests of all three cancel along a net of lines; bending the water first,
// and sliding each train's phase, makes that net waver, break and rejoin.
// Returns the distance from the net, 0 on a line.
float net(vec2 p, float t) {
  p += 0.46 * vec2(sin(p.y * 0.83 + t * 0.41), cos(p.x * 0.74 - t * 0.37));
  p += 0.23 * vec2(cos(p.y * 2.2 - t * 0.53 + p.x * 0.6), sin(p.x * 2.05 + t * 0.47 - p.y * 0.7));
  p += 0.08 * vec2(sin(p.y * 5.1 + t * 0.9), cos(p.x * 4.7 - t * 0.8));
  // The three phases sum to nearly nothing, which is what keeps the net
  // joined; the small slip left over opens and closes its crossings.
  float slip = 0.5 * sin(p.x * 0.31 - p.y * 0.27 + t * 0.33);
  float f = cos(p.x * 3.0 + t * 0.31 + slip)
          + cos(-1.5 * p.x + 2.598 * p.y - t * 0.27)
          + cos(-1.5 * p.x - 2.598 * p.y - t * 0.04);
  return abs(f + 1.0);
}

// The same net with one bend only, for the soft layer underneath.
float deepNet(vec2 p, float t) {
  p += 0.5 * vec2(sin(p.y * 0.9 + t * 0.4), cos(p.x * 0.8 - t * 0.35));
  float f = cos(p.x * 3.0 + t * 0.3) + cos(-1.5 * p.x + 2.598 * p.y - t * 0.26) + cos(-1.5 * p.x - 2.598 * p.y - t * 0.04);
  return abs(f + 1.0);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 centred = (frag - 0.5 * u_size) / u_size.y;
  float t = u_phase;
  vec2 p = centred * 7.5 / u_scale + t * vec2(0.035, 0.022);

  // The pointer's ripple: rings that travel outward and push the water.
  vec2 away = (frag - u_at) / u_size.y;
  float far = length(away);
  p += (away / (far + 0.0001)) * sin(far * 34.0 - t * 4.5) * exp(-far * 4.2) * smoothstep(0.0, 0.07, far) * 0.27 * u_ripple;

  float d = net(p, t);
  float core = exp(-d / u_thin);
  float halo = exp(-d / (u_thin * 5.5 + 0.12));
  // Broad patches where the pool is brighter, as under a moving surface.
  float patch = 0.62 + 0.38 * sin(p.x * 0.47 + t * 0.19) * sin(p.y * 0.41 - t * 0.15 + 1.3);
  float light = (core * 1.15 + halo * 0.34) * patch;

  float under = 0.0;
  if (u_depth > 0.5) {
    float d2 = deepNet(p * 0.46 + vec2(7.3, -2.1), t * 0.62 + 11.0);
    under = exp(-d2 / (u_thin * 2.4 + 0.1)) * 0.3 + exp(-d2 / 0.9) * 0.12;
  }

  float quiet = 1.0 - u_calm * exp(-(centred.x * centred.x / 0.5 + centred.y * centred.y / 0.11));
  light *= quiet * u_bright;
  under *= quiet * u_bright;

  float lum = dot(u_page, vec3(0.2126, 0.7152, 0.0722));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  // Dim web in the first colour, the bright lines in the second, the
  // crossings running on toward the text colour.
  vec3 tint = mix(u_low, u_high, smoothstep(0.3, 0.95, light));
  vec3 hot = mix(tint, u_ink, 0.55 * smoothstep(0.95, 1.5, light));
  vec3 lit = u_page + u_low * (0.05 * u_bright * quiet + under) + hot * min(light, 1.35);
  // On a light page the lines are ink, with much less of the soft halo.
  float line = (core * 1.1 + halo * 0.16) * patch * quiet * u_bright;
  vec3 inked = mix(u_page, u_low, clamp(under * 0.55, 0.0, 1.0));
  inked = mix(inked, mix(u_low, u_high, smoothstep(0.3, 0.95, line)), clamp(line, 0.0, 1.0));
  vec3 col = mix(inked, lit, dark);

  col += (hash(frag) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}
`

export function PoolLight({
  scale = 1,
  speed = 1,
  sharpness = 0.6,
  brightness = 1,
  color = "var(--primary)",
  crestColor = "var(--ring)",
  depth = true,
  pointerRipple = true,
  calm = 0.5,
  className,
  children,
}: PoolLightProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  // The water's own clock, so a change of speed never makes it jump, and the
  // eased pointer (as a share of the canvas, y up).
  const state = React.useRef({ phase: START, last: 0, x: 0.5, y: 0.5, toX: 0.5, toY: 0.5, ripple: 0, inside: false })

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
        const now = performance.now()
        const delta = s.last ? Math.min((now - s.last) / 1000, 0.064) : 0
        s.last = now
        if (reduced) {
          s.phase = START
          s.ripple = 0
        } else {
          s.phase += delta * speed * 1.25
          if (s.ripple < 0.02 && s.inside) {
            s.x = s.toX
            s.y = s.toY
          }
          const k = 1 - Math.exp(-delta * 6)
          s.x += (s.toX - s.x) * k
          s.y += (s.toY - s.y) * k
          s.ripple += ((s.inside && pointerRipple ? 1 : 0) - s.ripple) * (1 - Math.exp(-delta * 3))
        }
        const fine = clamp(sharpness)
        return {
          u_phase: s.phase,
          u_scale: clamp(scale, 0.3, 4),
          u_thin: 0.26 - 0.225 * Math.sqrt(fine),
          u_bright: clamp(brightness, 0, 1.5),
          u_depth: depth ? 1 : 0,
          u_ripple: s.ripple,
          u_calm: clamp(calm),
          u_at: [s.x * (el?.width || 1), s.y * (el?.height || 1)],
          u_page: read("var(--background)"),
          u_low: read(color),
          u_high: read(crestColor),
          u_ink: read("var(--foreground)"),
        }
      },
    },
    [scale, speed, sharpness, brightness, color, crestColor, depth, pointerRipple, calm]
  )

  // Without WebGL: a still wash of the two colours.
  const strength = Math.round(clamp(brightness, 0, 1.5) * 30)
  const fallback = {
    backgroundImage: [
      `radial-gradient(60% 70% at 22% 24%, color-mix(in oklab, ${crestColor} ${strength}%, transparent), transparent 70%)`,
      `radial-gradient(70% 80% at 80% 78%, color-mix(in oklab, ${color} ${strength + 12}%, transparent), transparent 72%)`,
      `radial-gradient(50% 60% at 70% 18%, color-mix(in oklab, ${color} ${strength}%, transparent), transparent 70%)`,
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
