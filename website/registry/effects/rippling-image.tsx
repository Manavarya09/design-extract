"use client"

// designlang effects: Rippling image.
// Written for the library; no third-party code.
// A picture drawn through WebGL that behaves like the surface of water: the
// pointer leaves a wake of ripples that bend the picture, split its colours
// slightly at the crests and settle back, and a single wave crosses the whole
// picture when the pointer arrives. The picture is anything a canvas can
// draw; without one it paints its own dusk scene in the theme's colours.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, noise2, onThemeChange, prefersReducedMotion, readColor, rgba, seeded, useFrame, useReducedMotion, type Rgb } from "./lib/fx"

/** Paints the picture. `color` turns any CSS colour, a var() included, into [r, g, b]. */
export type RipplingImageDraw = (ctx: CanvasRenderingContext2D, width: number, height: number, color: (css: string) => Rgb) => void

export type RipplingImageProps = {
  /** How far the ripples bend the picture. 0 leaves it still. */
  strength?: number
  /** Width of a ripple, as a share of the picture's height. */
  rippleSize?: number
  /** Seconds a ripple takes to settle. */
  decay?: number
  /** How far red and blue part at the crests. 0 keeps the colours together. */
  chromatic?: number
  /** The picture: a function that paints it, or an image, video or canvas element. */
  src?: RipplingImageDraw | CanvasImageSource
  /** What the picture shows, for screen readers. */
  alt?: string
  /** While no pointer is over it, a ghost pointer draws slow loops across the picture. */
  ghost?: boolean
  className?: string
}

const POINTS = 12
const WAVE_SECONDS = 1.6

const VERTEX = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}"

// Each trail point is (x, y, age in seconds, force). A ring spreads from each
// one; the rings push the picture outwards along their slope.
const FRAGMENT = `precision mediump float;
varying vec2 v;
uniform sampler2D u_picture;
uniform vec4 u_trail[${POINTS}];
uniform float u_aspect;
uniform float u_strength;
uniform float u_size;
uniform float u_decay;
uniform float u_chromatic;
uniform float u_wave;
void main(){
  vec2 at = vec2(v.x * u_aspect, v.y);
  vec2 push = vec2(0.);
  float crest = 0.;
  for (int i = 0; i < ${POINTS}; i++) {
    vec4 t = u_trail[i];
    float life = clamp(1. - t.z / u_decay, 0., 1.);
    vec2 d = at - vec2(t.x * u_aspect, t.y);
    float far = length(d) + .0001;
    float front = t.z * (.22 + u_size * 1.3);
    float swing = sin((far - front) * 6.2832 / (u_size * .7));
    float room = (far - front) / (u_size * .8);
    float amount = exp(-room * room) * life * life * t.w;
    push += d / far * swing * amount;
    crest += swing * amount;
  }
  if (u_wave >= 0.) {
    float along = v.x * .82 + (1. - v.y) * .18;
    float gap = along - (u_wave * 1.5 - .25);
    float amount = exp(-gap * gap / .012) * sin(3.1416 * u_wave);
    float swing = sin(gap * 34.);
    push += vec2(.9, -.25) * swing * amount * 1.4;
    crest += swing * amount * 1.2;
  }
  vec2 shift = push * u_strength * .03;
  shift.x /= u_aspect;
  vec2 base = (v - .5) * .95 + .5;
  vec3 colour = vec3(
    texture2D(u_picture, base - shift * (1. + u_chromatic)).r,
    texture2D(u_picture, base - shift).g,
    texture2D(u_picture, base - shift * (1. - u_chromatic)).b);
  colour += crest * u_strength * .11;
  gl_FragColor = vec4(colour, 1.);
}`

const mixRgb = (a: Rgb, b: Rgb, amount: number): Rgb => [lerp(a[0], b[0], amount), lerp(a[1], b[1], amount), lerp(a[2], b[2], amount)].map(Math.round) as Rgb

// The picture it paints when it is given none: a low sun over still water,
// two ridges, reeds in the foreground. Built from the accent and the second
// accent, so it changes with the theme.
const paintDusk: RipplingImageDraw = (ctx, w, h, color) => {
  const accent = color("var(--primary)")
  const second = color("var(--ring)")
  const night: Rgb = [4, 4, 12]
  const light: Rgb = [255, 255, 255]
  const deep = mixRgb(accent, night, 0.84)
  const glow = mixRgb(second, light, 0.2)
  const unit = h / 600
  const horizon = h * 0.6
  const sunX = w * 0.63
  const sunY = horizon - h * 0.1
  const random = seeded(41)

  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, rgba(deep))
  sky.addColorStop(0.5, rgba(mixRgb(accent, night, 0.45)))
  sky.addColorStop(0.84, rgba(mixRgb(accent, light, 0.08)))
  sky.addColorStop(1, rgba(mixRgb(accent, second, 0.55)))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, horizon)

  for (let i = 0; i < 110; i++) {
    const y = random() ** 1.6 * horizon * 0.62
    ctx.fillStyle = rgba(mixRgb(light, second, 0.25), 0.15 + random() * 0.6)
    ctx.beginPath()
    ctx.arc(random() * w, y, (0.4 + random() * 1.1) * unit, 0, Math.PI * 2)
    ctx.fill()
  }

  const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, h * 0.62)
  halo.addColorStop(0, rgba(glow, 0.75))
  halo.addColorStop(0.22, rgba(second, 0.34))
  halo.addColorStop(1, rgba(second, 0))
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, horizon)
  const disc = ctx.createRadialGradient(sunX, sunY - 8 * unit, 0, sunX, sunY, h * 0.085)
  disc.addColorStop(0, rgba(mixRgb(second, light, 0.75)))
  disc.addColorStop(1, rgba(glow))
  ctx.fillStyle = disc
  ctx.beginPath()
  ctx.arc(sunX, sunY, h * 0.085, 0, Math.PI * 2)
  ctx.fill()

  // Long thin clouds: round glows squashed flat.
  for (let i = 0; i < 9; i++) {
    const x = random() * w
    const y = horizon * (0.34 + random() * 0.52)
    const reach = w * (0.14 + random() * 0.26)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, 0.07 + random() * 0.05)
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, reach)
    const tone = mixRgb(i % 3 ? accent : second, light, 0.3)
    cloud.addColorStop(0, rgba(tone, 0.34))
    cloud.addColorStop(1, rgba(tone, 0))
    ctx.fillStyle = cloud
    ctx.beginPath()
    ctx.arc(0, 0, reach, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  const ridge = (base: number, rise: number, grain: number, seed: number, tone: Rgb) => {
    ctx.fillStyle = rgba(tone)
    ctx.beginPath()
    ctx.moveTo(0, horizon + 1)
    for (let x = 0; x <= w; x += 4) {
      const n = noise2((x / w) * grain + seed, seed) * 0.65 + noise2((x / w) * grain * 3.1 + seed, 7) * 0.25 + noise2((x / w) * grain * 9 + seed, 3) * 0.1
      ctx.lineTo(x, horizon - base * h - n * rise * h)
    }
    ctx.lineTo(w, horizon + 1)
    ctx.closePath()
    ctx.fill()
  }
  ridge(0.0, 0.2, 2.6, 3, mixRgb(mixRgb(accent, night, 0.3), second, 0.12))
  ridge(-0.01, 0.12, 4.2, 11, mixRgb(accent, night, 0.62))

  const water = ctx.createLinearGradient(0, horizon, 0, h)
  water.addColorStop(0, rgba(mixRgb(mixRgb(accent, night, 0.35), second, 0.2)))
  water.addColorStop(0.35, rgba(mixRgb(accent, night, 0.6)))
  water.addColorStop(1, rgba(deep))
  ctx.fillStyle = water
  ctx.fillRect(0, horizon, w, h - horizon)
  ctx.save()
  ctx.translate(sunX, horizon)
  ctx.scale(1, 0.5)
  const sheen = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.5)
  sheen.addColorStop(0, rgba(second, 0.42))
  sheen.addColorStop(1, rgba(second, 0))
  ctx.fillStyle = sheen
  ctx.fillRect(-sunX, 0, w, (h - horizon) * 2)
  ctx.restore()

  // The sun's path on the water, and the small glints everywhere else.
  ctx.lineCap = "round"
  for (let i = 0; i < 150; i++) {
    const depth = random() ** 1.4
    const y = horizon + 2 * unit + depth * (h - horizon)
    const half = (0.012 + depth * 0.1) * w * (0.3 + random())
    const x = sunX + (random() - 0.5) * (0.05 + depth * 0.2) * w
    ctx.strokeStyle = rgba(glow, 0.14 + (1 - depth) * 0.6 * random())
    ctx.lineWidth = (0.8 + depth * 3.2) * unit
    ctx.beginPath()
    ctx.moveTo(x - half, y)
    ctx.lineTo(x + half, y)
    ctx.stroke()
  }
  for (let i = 0; i < 220; i++) {
    const depth = random() ** 1.2
    const y = horizon + depth * (h - horizon)
    const half = (0.01 + depth * 0.05) * w * (0.4 + random())
    const x = random() * w
    ctx.strokeStyle = rgba(mixRgb(accent, light, 0.35), 0.05 + random() * 0.13)
    ctx.lineWidth = (0.6 + depth * 2) * unit
    ctx.beginPath()
    ctx.moveTo(x - half, y)
    ctx.lineTo(x + half, y)
    ctx.stroke()
  }

  // The near bank and its reeds, almost black.
  const bank = mixRgb(accent, night, 0.93)
  ctx.fillStyle = rgba(bank)
  ctx.beginPath()
  ctx.moveTo(0, h * 0.86)
  ctx.bezierCurveTo(w * 0.14, h * 0.83, w * 0.26, h * 0.93, w * 0.42, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = rgba(bank)
  for (let i = 0; i < 46; i++) {
    const x = random() * w * 0.36
    const foot = h * (0.88 + (x / w) * 0.3)
    const tall = h * (0.08 + random() * 0.2)
    const lean = (random() - 0.35) * 40 * unit
    ctx.lineWidth = (1 + random() * 1.6) * unit
    ctx.beginPath()
    ctx.moveTo(x, foot)
    ctx.quadraticCurveTo(x + lean * 0.2, foot - tall * 0.6, x + lean, foot - tall)
    ctx.stroke()
  }

  const edge = ctx.createRadialGradient(w / 2, h * 0.52, h * 0.3, w / 2, h * 0.52, Math.hypot(w, h) * 0.62)
  edge.addColorStop(0, rgba(night, 0))
  edge.addColorStop(1, rgba(night, 0.55))
  ctx.fillStyle = edge
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = rgba(i % 2 ? light : night, 0.03 + random() * 0.05)
    ctx.fillRect(random() * w, random() * h, unit * 1.2, unit * 1.2)
  }
}

export function RipplingImage({
  strength = 1,
  rippleSize = 0.14,
  decay = 1.8,
  chromatic = 0.4,
  src,
  alt = "A low sun over still water at dusk",
  ghost = false,
  className,
}: RipplingImageProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const [supported, setSupported] = React.useState(true)
  const still = reduced || !supported
  const render = React.useRef<((time: number, delta: number) => void) | null>(null)
  const tune = React.useRef({ strength, rippleSize, decay, chromatic, ghost })
  tune.current = { strength, rippleSize, decay, chromatic, ghost }
  const live = React.useRef({
    clock: 0,
    inside: false,
    x: 0.5,
    y: 0.5,
    lastX: -1,
    lastY: -1,
    lastDrop: -1,
    next: 0,
    wave: -1,
    waveDue: true,
    dirty: true,
    // x, y, the second it was dropped, force
    points: new Float32Array(POINTS * 4).fill(-99),
  })

  React.useEffect(() => {
    const wrap = root.current
    const view = canvas.current
    if (!wrap || !view) return
    const colors = new Map<string, Rgb>()
    const color = (css: string) => {
      let value = colors.get(css)
      if (!value) colors.set(css, (value = readColor(wrap, css)))
      return value
    }
    const fit = () => {
      const box = wrap.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      return [Math.max(1, Math.round(box.width * dpr)), Math.max(1, Math.round(box.height * dpr))]
    }
    // Paints the picture on a 2D canvas: the function, or the element fitted to cover.
    const paint = (target: HTMLCanvasElement, w: number, h: number) => {
      target.width = w
      target.height = h
      const ctx = target.getContext("2d")
      if (!ctx) return
      if (typeof src === "function" || !src) (src || paintDusk)(ctx, w, h, color)
      else {
        const any = src as { videoWidth?: number; naturalWidth?: number; width?: number | { baseVal: { value: number } }; videoHeight?: number; naturalHeight?: number; height?: number | { baseVal: { value: number } } }
        const sw = any.videoWidth || any.naturalWidth || (typeof any.width === "number" ? any.width : 0) || w
        const sh = any.videoHeight || any.naturalHeight || (typeof any.height === "number" ? any.height : 0) || h
        const scale = Math.max(w / sw, h / sh)
        try {
          ctx.drawImage(src, (w - sw * scale) / 2, (h - sh * scale) / 2, sw * scale, sh * scale)
        } catch {
          paintDusk(ctx, w, h, color)
        }
      }
    }
    const watch = (again: () => void) => {
      const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(again)
      resize?.observe(wrap)
      const undoTheme = onThemeChange(() => {
        colors.clear()
        again()
      })
      return () => {
        resize?.disconnect()
        undoTheme()
      }
    }

    // The still picture: reduced motion, or no WebGL.
    if (still || prefersReducedMotion()) {
      if (!still) return
      const again = () => {
        const [w, h] = fit()
        if (view.width !== w || view.height !== h || colors.size === 0) paint(view, w, h)
      }
      again()
      return watch(again)
    }

    const gl = view.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" })
    const compile = (type: number, source: string) => {
      const shader = gl?.createShader(type)
      if (!gl || !shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null
    }
    const vertex = compile(WebGLRenderingContext.VERTEX_SHADER, VERTEX)
    const fragment = compile(WebGLRenderingContext.FRAGMENT_SHADER, FRAGMENT)
    const program = gl?.createProgram()
    if (!gl || !vertex || !fragment || !program) {
      setSupported(false)
      return
    }
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setSupported(false)
      return
    }
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(program, "p")
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    const where = (name: string) => gl.getUniformLocation(program, name)
    const u = {
      trail: where("u_trail"),
      aspect: where("u_aspect"),
      strength: where("u_strength"),
      size: where("u_size"),
      decay: where("u_decay"),
      chromatic: where("u_chromatic"),
      wave: where("u_wave"),
    }
    gl.uniform1i(where("u_picture"), 0)

    const s = live.current
    const picture = document.createElement("canvas")
    let lost = false
    const again = () => {
      if (lost) return
      const [w, h] = fit()
      if (view.width === w && view.height === h && colors.size) return
      view.width = w
      view.height = h
      paint(picture, w, h)
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
      } catch {
        // A picture from another site that may not be read: show it plainly.
        setSupported(false)
        return
      }
      gl.viewport(0, 0, w, h)
      s.dirty = true
    }
    again()
    const unwatch = watch(again)

    const drop = (x: number, y: number, force: number) => {
      s.points.set([x, y, s.clock, force], s.next * 4)
      s.next = (s.next + 1) % POINTS
      s.lastX = x
      s.lastY = y
      s.lastDrop = s.clock
    }
    const trail = new Float32Array(POINTS * 4)
    render.current = (_, delta) => {
      if (lost) return
      const t = tune.current
      s.clock += delta
      const aspect = view.width / Math.max(view.height, 1)
      if (s.waveDue && s.clock > 0.35) {
        s.waveDue = false
        s.wave = s.clock
      }
      if (!s.inside && t.ghost) {
        // Two slow loops, one inside the other.
        s.x = 0.5 + 0.33 * Math.sin(s.clock * 0.62) + 0.06 * Math.sin(s.clock * 1.9)
        s.y = 0.47 + 0.27 * Math.sin(s.clock * 1.24 + 0.5)
      }
      if (s.inside || t.ghost) {
        const moved = Math.hypot((s.x - s.lastX) * aspect, s.y - s.lastY)
        if (s.lastX < 0 || moved > 0.04) drop(s.x, s.y, s.lastX < 0 ? 0.7 : clamp(moved / Math.max(s.clock - s.lastDrop, 0.016) / 1.4, 0.4, 1))
      }
      let alive = false
      for (let i = 0; i < POINTS; i++) {
        const age = s.clock - s.points[i * 4 + 2]
        const on = age < t.decay
        if (on) alive = true
        trail[i * 4] = s.points[i * 4]
        trail[i * 4 + 1] = s.points[i * 4 + 1]
        trail[i * 4 + 2] = on ? age : 0
        trail[i * 4 + 3] = on ? s.points[i * 4 + 3] : 0
      }
      const wave = s.wave >= 0 ? (s.clock - s.wave) / WAVE_SECONDS : -1
      if (wave >= 1) s.wave = -1
      // Nothing moving and the settled frame already drawn: leave it.
      if (!alive && s.wave < 0 && !s.dirty) return
      s.dirty = alive || s.wave >= 0
      gl.uniform4fv(u.trail, trail)
      gl.uniform1f(u.aspect, aspect)
      gl.uniform1f(u.strength, t.strength)
      gl.uniform1f(u.size, clamp(t.rippleSize, 0.02, 1))
      gl.uniform1f(u.decay, Math.max(t.decay, 0.1))
      gl.uniform1f(u.chromatic, t.chromatic)
      gl.uniform1f(u.wave, wave >= 0 && wave < 1 ? wave : -1)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const onLost = (event: Event) => {
      event.preventDefault()
      lost = true
      setSupported(false)
    }
    view.addEventListener("webglcontextlost", onLost)
    return () => {
      unwatch()
      view.removeEventListener("webglcontextlost", onLost)
      render.current = null
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
      gl.deleteBuffer(buffer)
    }
  }, [still, src])

  // A page may only hold a few WebGL contexts, so this one is given back once
  // the canvas has really gone.
  React.useEffect(() => {
    const view = canvas.current
    if (still) return
    return () => {
      window.setTimeout(() => {
        if (view && !view.isConnected) view.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext()
      }, 0)
    }
  }, [still])

  useFrame(root, (time, delta) => render.current?.(time, delta), !still)

  const place = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const s = live.current
    s.x = clamp((event.clientX - box.left) / Math.max(box.width, 1))
    s.y = clamp(1 - (event.clientY - box.top) / Math.max(box.height, 1))
    if (!s.inside) {
      s.inside = true
      s.lastX = -1
      s.wave = s.clock
    }
  }

  return (
    <div
      ref={root}
      role="img"
      aria-label={alt}
      className={cn("relative overflow-hidden bg-card", className)}
      onPointerMove={still ? undefined : place}
      onPointerLeave={() => {
        live.current.inside = false
      }}
    >
      <canvas key={still ? "still" : "live"} ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
    </div>
  )
}
