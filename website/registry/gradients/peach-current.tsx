"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

// designlang gradient: Peach current. Peach, coral and a cool aqua wandering over cream. Light enough for dark text.
// A background drawn live by a WebGL shader: put content inside it, or use it
// as a section. No package. It stops when it is off screen, draws one still
// frame for people who ask for less motion, and shows a CSS gradient where
// there is no WebGL.
// From https://designlang.app/library/gradients/peach-current (MIT).

const FRAGMENT = `precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uColors[4];
uniform vec3 uBase;
uniform float uScale;
uniform float uFlow;
uniform float uSeed;
uniform float uGrain;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
vec2 space() { return (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y) * uScale + mod(uSeed, 97.0) * vec2(1.37, 2.11); }
vec3 finish(vec3 c) {
  float n = hash(gl_FragCoord.xy + fract(uTime * 0.37) * 311.0) - 0.5;
  return clamp(c + n * uGrain * 0.5, 0.0, 1.0);
}
vec2 point(float i, float t) {
  return vec2(0.5 + 0.38 * sin(t * (0.7 + 0.13 * i) + i * 1.9 + uSeed), 0.5 + 0.38 * cos(t * (0.6 + 0.11 * i) + i * 2.7 + uSeed * 0.7));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 aspect = uRes / min(uRes.x, uRes.y);
  float t = uTime * 0.16;
  vec2 w = uv + uFlow * 0.22 * (vec2(fbm(uv * 2.2 * uScale + t + uSeed), fbm(uv * 2.2 * uScale - t + uSeed + 7.0)) - 0.5);
  vec3 c = uBase;
  for (int i = 0; i < 4; i++) {
    vec2 d = (w - point(float(i), t)) * aspect;
    c = mix(c, uColors[i], exp(-dot(d, d) * 5.0 / (uScale * uScale)) * 0.95);
  }
  gl_FragColor = vec4(finish(c), 1.0);
}
`

type ShaderSettings = { colors: string[]; base: string; scale: number; flow: number; seed: number; grain: number; speed: number }

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"

function rgb(hex: string): number[] {
  const n = parseInt(hex.slice(1, 7), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function mountShader(canvas: HTMLCanvasElement, fragment: string, start: ShaderSettings) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" })
  if (!gl || gl.isContextLost()) return null
  const program = gl.createProgram()!
  const add = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  add(gl.VERTEX_SHADER, VERT)
  add(gl.FRAGMENT_SHADER, fragment)
  gl.bindAttribLocation(program, 0, "p")
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const u = { time: at("uTime"), res: at("uRes"), colors: at("uColors"), base: at("uBase"), scale: at("uScale"), flow: at("uFlow"), seed: at("uSeed"), grain: at("uGrain") }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)")
  let s: ShaderSettings = start
  let time = 12
  let last = 0
  let frame = 0
  let seen = true
  const draw = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio))
    const h = Math.max(1, Math.round(canvas.clientHeight * ratio))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    gl.viewport(0, 0, w, h)
    gl.uniform1f(u.time, time)
    gl.uniform2f(u.res, w, h)
    gl.uniform3fv(u.colors, [0, 1, 2, 3].flatMap((i) => rgb(s.colors[Math.min(i, s.colors.length - 1)])))
    gl.uniform3fv(u.base, rgb(s.base))
    gl.uniform1f(u.scale, s.scale)
    gl.uniform1f(u.flow, s.flow)
    gl.uniform1f(u.seed, s.seed)
    gl.uniform1f(u.grain, s.grain)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const moving = () => s.speed > 0 && seen && !still.matches
  const tick = (now: number) => {
    frame = 0
    time += (Math.min(now - (last || now), 50) / 1000) * s.speed
    last = now
    draw()
    if (moving()) frame = requestAnimationFrame(tick)
  }
  const go = () => {
    if (frame) return
    last = 0
    if (moving()) frame = requestAnimationFrame(tick)
    else draw()
  }
  const seenBy = new IntersectionObserver(([entry]: IntersectionObserverEntry[]) => {
    seen = entry.isIntersecting
    go()
  })
  const sized = new ResizeObserver(() => {
    if (!frame) draw()
  })
  seenBy.observe(canvas)
  sized.observe(canvas)
  still.addEventListener("change", go)
  draw()
  return {
    update(next: ShaderSettings) {
      s = next
      go()
    },
    destroy() {
      cancelAnimationFrame(frame)
      seenBy.disconnect()
      sized.disconnect()
      still.removeEventListener("change", go)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

const SPEEDS = { slow: 0.55, medium: 1, fast: 1.8 }

export type PeachCurrentGradientProps = React.HTMLAttributes<HTMLDivElement> & {
  /** The four colours, in order. Hex, like "#ff6a2b". */
  colors?: string[]
  /** The colour under them, also hex. */
  base?: string
  /** Zoom: about 0.4 to 2.5. */
  scale?: number
  /** Flow: about 0 to 2. */
  flow?: number
  /** Another variation of the same look: any whole number from 1 to 999. */
  variation?: number
  /** How much film grain, 0 to about 0.6. */
  grain?: number
  /** How fast it moves. */
  speed?: keyof typeof SPEEDS
  /** Let it move. It always stays still for people who ask for less motion. */
  animate?: boolean
}

export function PeachCurrentGradient({ colors = ["#ff9a6b","#ffd2a8","#ff6f61","#8fd3cc"], base = "#fff1e6", scale = 1.1, flow = 1, variation = 9, grain = 0.1, speed = "medium", animate = true, className, style, children, ...props }: PeachCurrentGradientProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const shader = React.useRef<ReturnType<typeof mountShader>>(null)
  const settings: ShaderSettings = { colors, base, scale, flow, seed: variation, grain, speed: animate ? SPEEDS[speed] : 0 }
  const latest = React.useRef(settings)
  latest.current = settings
  const key = JSON.stringify(settings)
  React.useEffect(() => {
    if (!canvas.current) return
    shader.current = mountShader(canvas.current, FRAGMENT, latest.current)
    return () => {
      shader.current?.destroy()
      shader.current = null
    }
  }, [])
  React.useEffect(() => {
    shader.current?.update(latest.current)
  }, [key])
  const fallback = [
    `radial-gradient(at 20% 25%, ${colors[0]} 0px, transparent 55%)`,
    `radial-gradient(at 80% 20%, ${colors[1]} 0px, transparent 55%)`,
    `radial-gradient(at 70% 85%, ${colors[2]} 0px, transparent 55%)`,
    `radial-gradient(at 15% 90%, ${colors[3] || colors[0]} 0px, transparent 55%)`,
    base,
  ].join(", ")
  return (
    <div className={cn("relative isolate overflow-hidden", className)} style={{ background: fallback, ...style }} {...props}>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 block h-full w-full" />
      {children}
    </div>
  )
}
