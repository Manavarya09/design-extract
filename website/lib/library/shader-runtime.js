// The WebGL gradients' runtime: draws one fragment shader over a canvas and
// keeps it moving. The site runs this file; each WebGL gradient's React
// component carries the same code in TypeScript (RUNTIME_TS in shaders.js),
// and the tests check the two say the same thing, so keep them in step.
//
// It draws at most 1.5 device pixels per CSS pixel (the picture is soft, so
// more is wasted), stops when the canvas is off screen, draws one still frame
// for people who ask for less motion, and gives back null when there is no
// WebGL, so the caller can keep its CSS fallback.

// runtime:start
const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"

function rgb(hex) {
  const n = parseInt(hex.slice(1, 7), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function mountShader(canvas, fragment, start) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" })
  if (!gl || gl.isContextLost()) return null
  const program = gl.createProgram()
  const add = (type, source) => {
    const shader = gl.createShader(type)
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
  const at = (name) => gl.getUniformLocation(program, name)
  const u = { time: at("uTime"), res: at("uRes"), colors: at("uColors"), base: at("uBase"), scale: at("uScale"), flow: at("uFlow"), seed: at("uSeed"), grain: at("uGrain") }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)")
  let s = start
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
  const tick = (now) => {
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
  const seenBy = new IntersectionObserver(([entry]) => {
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
    update(next) {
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
// runtime:end

export { mountShader };
