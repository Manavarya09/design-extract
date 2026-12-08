"use client"

// designlang effects: Aurora hero.
// Written for the library; no third-party code.
// A hero for a product launch: curtains of light drift slowly across the
// top of the section behind a very large headline, with a one-line lede, an
// email sign-up and three small proof chips underneath. The curtains lean
// toward the pointer and brighten around it. On a dark page the light is
// added to the page; on a light page it tints it. Grain keeps the light from
// banding. Without WebGL, and on the server, it is a still CSS picture in the
// same colours. With reduced motion one still frame is drawn.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion, useShader } from "./lib/fx"

export type AuroraHeroProps = {
  /** The headline. Short is better: it is set very large. */
  headline?: string
  /** One line under the headline. */
  lede?: string
  /** A small announcement above the headline, after a "New" tag. Empty leaves it out. */
  eyebrow?: string
  /** Label of the sign-up button. */
  cta?: string
  /** Three short facts shown as chips under the form. */
  proof?: string[]
  /** Brightness of the light, 0 to 1.5. */
  intensity?: number
  /** How fast the curtains drift. 1 is slow. */
  speed?: number
  /** How strongly the light leans toward the pointer, 0 to 1. */
  pull?: number
  /** The main colour of the light. The second is always var(--ring). */
  color?: string
  /** Film grain over the light, 0 to 1. */
  grain?: number
  /** Called with the address when the form is sent. */
  onSubmit?: (email: string) => void
  className?: string
}

// The moment drawn for the still picture, and where the motion starts.
const START = 23

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_intensity;
uniform float u_pull;
uniform float u_near;
uniform float u_grain;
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
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float s = 0.5 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.02 + 7.3;
  s += 0.3 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.02 + 7.3;
  return s + 0.2 * noise(p);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  float aspect = u_size.x / u_size.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = u_phase;

  // The pointer draws the light toward itself.
  vec2 m = vec2(u_at.x * aspect, u_at.y);
  vec2 d = m - p;
  float near = exp(-dot(d, d) * 2.6) * u_near;
  p += d * near * u_pull * 0.45;

  vec3 sum = vec3(0.0);
  float amount = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float x = p.x * (0.85 + fi * 0.3) + fi * 3.7;
    // Where the lower hem of this curtain hangs, swaying slowly.
    float sway = fbm(vec2(x * 1.1 + t * 0.045 * (1.0 + fi * 0.35), t * 0.03 + fi * 2.3));
    float hem = 0.5 + (sway - 0.5) * 0.5 + fi * 0.07;
    float above = p.y - hem;
    // A bright hem that fades upward, longest for the back curtain.
    float band = smoothstep(-0.035, 0.025, above) * exp(-max(above, 0.0) * (3.4 - fi * 0.7));
    // Folds running up the curtain.
    float folds = 0.45 + 0.55 * noise(vec2(x * 11.0 + t * 0.22, fi * 4.0 + t * 0.05));
    band *= folds * (0.65 + 0.35 * sin(x * 1.7 + t * 0.17 + fi * 1.3));
    vec3 tone = i == 0 ? u_first : (i == 1 ? mix(u_first, u_second, 0.55) : u_second);
    float weight = 1.0 - fi * 0.22;
    sum += tone * band * weight;
    amount += band * weight;
  }
  // A soft bloom where the pointer is.
  vec3 middle = mix(u_first, u_second, 0.4);
  sum += middle * near * 0.35 * u_pull;
  amount += near * 0.35 * u_pull;

  vec3 tone = sum / max(amount, 0.001);
  float a = clamp(amount * u_intensity * 0.9, 0.0, 1.2);
  // Keep the top edge and the lower half quiet.
  a *= smoothstep(1.08, 0.8, uv.y) * smoothstep(0.18, 0.42, uv.y);

  float lum = dot(u_page, vec3(0.299, 0.587, 0.114));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);
  vec3 onDark = 1.0 - (1.0 - u_page) * (1.0 - clamp(tone * a, 0.0, 1.0));
  vec3 onLight = mix(u_page, tone, clamp(a * 0.42, 0.0, 0.55));
  vec3 col = mix(onLight, onDark, dark);

  col += (hash(gl_FragCoord.xy + floor(u_time * 24.0) * 5.17) - 0.5) * u_grain * 0.11;
  gl_FragColor = vec4(col, 1.0);
}
`

const DEFAULT_PROOF = ["SOC 2 Type II", "99.99% ingest uptime", "4 min median time to cause"]

export function AuroraHero({
  headline = "Every incident, already explained.",
  lede = "Tideline joins your logs, traces and deploys into one timeline, so whoever is on call opens the page and sees what changed, where, and who shipped it.",
  eyebrow = "Deploy diffs inside every alert",
  cta = "Get started",
  proof = DEFAULT_PROOF,
  intensity = 1,
  speed = 1,
  pull = 0.5,
  color = "var(--primary)",
  grain = 0.35,
  onSubmit,
  className,
}: AuroraHeroProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const id = React.useId()
  const [sent, setSent] = React.useState("")
  // The light's own clock, so a change of speed never makes it jump, and the
  // eased pointer.
  const state = React.useRef({ phase: START, last: 0, x: 0.5, y: 0.7, toX: 0.5, toY: 0.7, near: 0, inside: false })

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
      maxDpr: 0.8,
      stillAt: START,
      uniforms(read) {
        const s = state.current
        const now = performance.now()
        const delta = s.last ? Math.min((now - s.last) / 1000, 0.064) : 0
        s.last = now
        if (reduced) {
          s.phase = START
          s.near = 0
        } else {
          s.phase += delta * speed
          const k = 1 - Math.exp(-delta * 3)
          s.x += (s.toX - s.x) * k
          s.y += (s.toY - s.y) * k
          s.near += ((s.inside ? 1 : 0) - s.near) * (1 - Math.exp(-delta * 2))
        }
        return {
          u_phase: s.phase,
          u_intensity: clamp(intensity, 0, 1.5),
          u_pull: clamp(pull),
          u_near: s.near,
          u_grain: clamp(grain),
          u_at: [s.x, s.y],
          u_page: read("var(--background)"),
          u_first: read(color),
          u_second: read("var(--ring)"),
        }
      },
    },
    [speed, intensity, pull, color, grain]
  )

  // The same light as still gradients: what the server sends and what stays
  // without WebGL.
  const strong = `${Math.round(clamp(intensity, 0, 1.5) * 34)}%`
  const still = [
    `radial-gradient(60% 38% at 28% 18%, color-mix(in oklab, ${color} ${strong}, transparent), transparent 72%)`,
    `radial-gradient(52% 34% at 72% 24%, color-mix(in oklab, var(--ring) ${strong}, transparent), transparent 70%)`,
    `radial-gradient(80% 30% at 50% 6%, color-mix(in oklab, ${color} ${strong}, transparent), transparent 75%)`,
  ].join(", ")

  const send = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get("email") || "").trim()
    if (!email) return
    onSubmit?.(email)
    setSent(email)
  }

  const chips = proof.slice(0, 3)

  return (
    <section className={cn("relative isolate overflow-hidden bg-background text-foreground", className)}>
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: still }} />
      <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 -z-10 size-full", !supported && "hidden")} />
      {/* A fade, so the form sits on the plain page. */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-b from-transparent to-background" />

      <div className="mx-auto flex min-h-[38rem] max-w-5xl flex-col items-center justify-center px-5 pt-24 pb-20 text-center sm:px-8 sm:pt-32 sm:pb-24">
        {eyebrow ? (
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 py-1 pr-3 pl-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm sm:text-sm">
            <span className="rounded-full bg-primary px-2 py-0.5 text-[0.7rem] font-semibold text-primary-foreground sm:text-xs">New</span>
            {eyebrow}
          </p>
        ) : null}

        <h1 className="mt-7 max-w-[13ch] font-pack-display text-[clamp(2.75rem,8.6vw,6.75rem)] leading-[0.94] tracking-[-0.048em] text-balance">
          {headline}
        </h1>

        <p className="mt-6 max-w-[54ch] text-base text-muted-foreground text-pretty sm:text-lg">{lede}</p>

        <form onSubmit={send} className="mt-9 w-full max-w-md">
          <div className="flex flex-col gap-2 rounded-button border border-border bg-card/80 p-1.5 backdrop-blur-sm sm:flex-row sm:items-center">
            <label htmlFor={`${id}-email`} className="sr-only">
              Work email
            </label>
            <input
              id={`${id}-email`}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              className="h-11 min-w-0 flex-1 rounded-button border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {cta}
            </button>
          </div>
          <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-muted-foreground">
            {sent ? `Thanks. A sign-in link is on its way to ${sent}.` : ""}
          </p>
        </form>

        {chips.length ? (
          <ul className="mt-4 flex flex-wrap items-center justify-center gap-2" aria-label="Why teams trust Tideline">
            {chips.map((chip) => (
              <li key={chip} className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur-sm">
                <span aria-hidden="true" className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
                {chip}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  )
}
