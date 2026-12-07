"use client"

// designlang effects: the small kit every effect shares.
// Written for the library; no third-party code.
//
// What it holds:
//   useReducedMotion   whether the person asked for less motion
//   useInView          whether an element is on screen
//   useFrame           a requestAnimationFrame loop that stops when the
//                      element is off screen or the tab is hidden
//   useCanvas          a 2D canvas kept at the right size and sharpness, with
//                      the same pausing, a pointer position and theme colours
//   useShader          one fragment shader on a WebGL canvas, same pausing,
//                      and a flag that says when WebGL is not available
//   readColor          any CSS colour (a var() included) as numbers
//   onThemeChange      runs a callback when the page's theme changes

import * as React from "react"

export type Rgb = [number, number, number]

const canUseDom = typeof window !== "undefined"
const useIsoEffect = canUseDom ? React.useLayoutEffect : React.useEffect

// ---------------------------------------------------------------------------
// Reduced motion. False on the server and on the first client render, so the
// markup matches; the real answer arrives before the first paint.

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false)
  useIsoEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])
  return reduced
}

/** The answer right now, for code that runs outside React's render. */
export function prefersReducedMotion(): boolean {
  return canUseDom && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

// ---------------------------------------------------------------------------
// On screen or not.

export function useInView<T extends Element>(
  ref: React.RefObject<T | null>,
  { once = false, margin = "0px", amount = 0 }: { once?: boolean; margin?: string; amount?: number } = {}
): boolean {
  const [inView, setInView] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting && entry.intersectionRatio >= amount
        if (visible) {
          setInView(true)
          if (once) observer.disconnect()
        } else if (!once) setInView(false)
      },
      { rootMargin: margin, threshold: amount ? [0, amount] : 0 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, once, margin, amount])
  return inView
}

// ---------------------------------------------------------------------------
// Theme colours as numbers. A canvas cannot read var(--primary), so the
// colour is painted on a one-pixel canvas and read back. Works for any CSS
// colour format.

let probe: CanvasRenderingContext2D | null = null

export function readColor(el: Element, css: string): Rgb {
  if (!canUseDom) return [0, 0, 0]
  let value = css.trim()
  const name = value.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/)
  if (name) value = getComputedStyle(el).getPropertyValue(name[1]).trim() || name[2] || ""
  if (!probe) {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = 1
    probe = canvas.getContext("2d", { willReadFrequently: true })
  }
  if (!probe || !value) return [0, 0, 0]
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = "#000"
  probe.fillStyle = value
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

export const rgba = (c: Rgb, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`

/** Runs `fn` when the theme on <html> or <body> changes. Returns the undo. */
export function onThemeChange(fn: () => void): () => void {
  if (!canUseDom || typeof MutationObserver === "undefined") return () => {}
  const observer = new MutationObserver(fn)
  const watch = { attributes: true, attributeFilter: ["class", "style", "data-theme"] }
  observer.observe(document.documentElement, watch)
  if (document.body) observer.observe(document.body, watch)
  const scheme = window.matchMedia("(prefers-color-scheme: dark)")
  scheme.addEventListener("change", fn)
  return () => {
    observer.disconnect()
    scheme.removeEventListener("change", fn)
  }
}

// ---------------------------------------------------------------------------
// A frame loop that only runs while it is worth running: the element is on
// screen, the tab is showing, and `active` is true.

export function useFrame(
  ref: React.RefObject<Element | null>,
  frame: (time: number, delta: number) => void,
  active = true
) {
  const saved = React.useRef(frame)
  saved.current = frame
  React.useEffect(() => {
    const el = ref.current
    if (!el || !active) return
    let raf = 0
    let last = 0
    let elapsed = 0
    let onScreen = typeof IntersectionObserver === "undefined"
    const tick = (now: number) => {
      const delta = last ? Math.min(now - last, 64) : 16
      last = now
      elapsed += delta
      saved.current(elapsed / 1000, delta / 1000)
      raf = requestAnimationFrame(tick)
    }
    const sync = () => {
      const run = onScreen && !document.hidden
      if (run && !raf) {
        last = 0
        raf = requestAnimationFrame(tick)
      } else if (!run && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting
            sync()
          })
    observer?.observe(el)
    document.addEventListener("visibilitychange", sync)
    sync()
    return () => {
      observer?.disconnect()
      document.removeEventListener("visibilitychange", sync)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [ref, active])
}

// ---------------------------------------------------------------------------
// The pointer over an element, in the element's own pixels.

export type Pointer = { x: number; y: number; inside: boolean; down: boolean }

function trackPointer(el: HTMLElement, pointer: Pointer, onPress?: (x: number, y: number) => void) {
  const place = (event: PointerEvent) => {
    const box = el.getBoundingClientRect()
    pointer.x = event.clientX - box.left
    pointer.y = event.clientY - box.top
    pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= box.width && pointer.y <= box.height
  }
  const move = (event: PointerEvent) => place(event)
  const leave = () => {
    pointer.inside = false
    pointer.down = false
  }
  const down = (event: PointerEvent) => {
    place(event)
    if (!pointer.inside) return
    pointer.down = true
    onPress?.(pointer.x, pointer.y)
  }
  const up = () => {
    pointer.down = false
  }
  // On the window, so a canvas that sits behind other content still hears it.
  window.addEventListener("pointermove", move, { passive: true })
  window.addEventListener("pointerdown", down, { passive: true })
  window.addEventListener("pointerup", up, { passive: true })
  document.documentElement.addEventListener("pointerleave", leave)
  return () => {
    window.removeEventListener("pointermove", move)
    window.removeEventListener("pointerdown", down)
    window.removeEventListener("pointerup", up)
    document.documentElement.removeEventListener("pointerleave", leave)
  }
}

// ---------------------------------------------------------------------------
// A 2D canvas.

export type Stage = {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  /** Size in CSS pixels. Draw in these; the scale is already applied. */
  width: number
  height: number
  dpr: number
  pointer: Pointer
  /** A CSS colour (var() included) as [r, g, b]. Cached until the theme changes. */
  color: (css: string) => Rgb
  /** True when drawing the one still frame for reduced motion. */
  still: boolean
}

export type CanvasOptions = {
  /** Called at the start and after every resize or theme change. */
  setup?: (stage: Stage) => void
  /** Called every frame with seconds since the start and since the last frame. */
  frame: (stage: Stage, time: number, delta: number) => void
  /** Called when the pointer is pressed over the canvas. */
  press?: (stage: Stage, x: number, y: number) => void
  /** The moment, in seconds, drawn as the still picture for reduced motion. */
  stillAt?: number
  /** Device pixel ratio is capped at this. */
  maxDpr?: number
  /** Stop the loop without unmounting. */
  paused?: boolean
}

export function useCanvas(
  ref: React.RefObject<HTMLCanvasElement | null>,
  options: CanvasOptions,
  deps: React.DependencyList = []
) {
  const saved = React.useRef(options)
  saved.current = options
  const reduced = useReducedMotion()
  const stageRef = React.useRef<Stage | null>(null)
  const { paused = false, maxDpr = 2, stillAt = 4 } = options

  React.useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const colors = new Map<string, Rgb>()
    const stage: Stage = {
      canvas,
      ctx,
      width: 0,
      height: 0,
      dpr: 1,
      pointer: { x: 0, y: 0, inside: false, down: false },
      color: (css) => {
        let value = colors.get(css)
        if (!value) colors.set(css, (value = readColor(canvas, css)))
        return value
      },
      still: reduced,
    }
    stageRef.current = stage
    const drawStill = () => saved.current.frame(stage, stillAt, 0)
    const fit = () => {
      const box = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
      stage.width = Math.max(1, box.width)
      stage.height = Math.max(1, box.height)
      stage.dpr = dpr
      canvas.width = Math.round(stage.width * dpr)
      canvas.height = Math.round(stage.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      saved.current.setup?.(stage)
      if (reduced || paused) drawStill()
    }
    fit()
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit)
    resize?.observe(canvas)
    const undoTheme = onThemeChange(() => {
      colors.clear()
      saved.current.setup?.(stage)
      if (reduced || paused) drawStill()
    })
    const undoPointer = reduced
      ? () => {}
      : trackPointer(canvas, stage.pointer, (x, y) => saved.current.press?.(stage, x, y))
    return () => {
      resize?.disconnect()
      undoTheme()
      undoPointer()
      stageRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, reduced, paused, maxDpr, stillAt, ...deps])

  useFrame(
    ref,
    (time, delta) => {
      const stage = stageRef.current
      if (stage) saved.current.frame(stage, time, delta)
    },
    !reduced && !paused
  )
}

// ---------------------------------------------------------------------------
// One fragment shader over the whole canvas. The shader gets:
//   uniform vec2 u_size;     canvas size in device pixels
//   uniform float u_time;    seconds
//   uniform vec2 u_pointer;  pointer in device pixels, y up; -1 when outside
// plus whatever `uniforms` returns (a number, or an array of 2, 3 or 4).
// Returns false when WebGL is not available or the shader does not compile,
// so the component can show a CSS picture instead.

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"

export type ShaderOptions = {
  fragment: string
  uniforms?: (read: (css: string) => [number, number, number]) => Record<string, number | number[]>
  stillAt?: number
  maxDpr?: number
  paused?: boolean
}

export function useShader(
  ref: React.RefObject<HTMLCanvasElement | null>,
  options: ShaderOptions,
  deps: React.DependencyList = []
): boolean {
  const saved = React.useRef(options)
  saved.current = options
  const reduced = useReducedMotion()
  const [supported, setSupported] = React.useState(true)
  const draw = React.useRef<((time: number) => void) | null>(null)
  const { paused = false, maxDpr = 1.5, stillAt = 4 } = options

  React.useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" })
    if (!gl) {
      setSupported(false)
      return
    }
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader)
        return null
      }
      return shader
    }
    const vertex = compile(gl.VERTEX_SHADER, VERTEX)
    const fragment = compile(gl.FRAGMENT_SHADER, `precision mediump float;\n${saved.current.fragment}`)
    const program = gl.createProgram()
    if (!vertex || !fragment || !program) {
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

    const locations = new Map<string, WebGLUniformLocation | null>()
    const locate = (name: string) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name))
      return locations.get(name) || null
    }
    const colors = new Map<string, [number, number, number]>()
    const read = (css: string) => {
      let value = colors.get(css)
      if (!value) {
        const [r, g, b] = readColor(canvas, css)
        colors.set(css, (value = [r / 255, g / 255, b / 255]))
      }
      return value
    }
    const pointer: Pointer = { x: 0, y: 0, inside: false, down: false }
    let dpr = 1
    let lost = false
    const render = (time: number) => {
      if (lost) return
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(locate("u_size"), canvas.width, canvas.height)
      gl.uniform1f(locate("u_time"), time)
      gl.uniform2f(locate("u_pointer"), pointer.inside ? pointer.x * dpr : -1, pointer.inside ? canvas.height - pointer.y * dpr : -1)
      const extra = saved.current.uniforms?.(read) || {}
      for (const [name, value] of Object.entries(extra)) {
        const where = locate(name)
        if (!where) continue
        if (typeof value === "number") gl.uniform1f(where, value)
        else if (value.length === 2) gl.uniform2f(where, value[0], value[1])
        else if (value.length === 3) gl.uniform3f(where, value[0], value[1], value[2])
        else gl.uniform4f(where, value[0], value[1], value[2], value[3])
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    draw.current = render
    const fit = () => {
      const box = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
      canvas.width = Math.max(1, Math.round(box.width * dpr))
      canvas.height = Math.max(1, Math.round(box.height * dpr))
      if (reduced || paused) render(stillAt)
    }
    fit()
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit)
    resize?.observe(canvas)
    const undoTheme = onThemeChange(() => {
      colors.clear()
      if (reduced || paused) render(stillAt)
    })
    const undoPointer = reduced ? () => {} : trackPointer(canvas, pointer)
    const onLost = (event: Event) => {
      event.preventDefault()
      lost = true
      setSupported(false)
    }
    canvas.addEventListener("webglcontextlost", onLost)
    return () => {
      resize?.disconnect()
      undoTheme()
      undoPointer()
      canvas.removeEventListener("webglcontextlost", onLost)
      draw.current = null
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
      gl.deleteBuffer(buffer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, reduced, paused, maxDpr, stillAt, ...deps])

  // A page may only hold a few WebGL contexts, so this one is given back as
  // soon as the canvas has really gone (not when the effect merely re-runs).
  React.useEffect(() => {
    const canvas = ref.current
    return () => {
      window.setTimeout(() => {
        if (canvas && !canvas.isConnected) canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext()
      }, 0)
    }
  }, [ref])

  useFrame(ref, (time) => draw.current?.(time), supported && !reduced && !paused)
  return supported
}

// ---------------------------------------------------------------------------
// Small things several effects need.

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
export const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount

/** A repeatable random number generator, so server and browser draw the same thing. */
export function seeded(seed: number) {
  let state = seed >>> 0 || 1
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Smooth 2D noise in the range 0 to 1. Cheap enough to call per point per frame. */
export function noise2(x: number, y: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const hash = (a: number, b: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return s - Math.floor(s)
  }
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v)
}
