// The WebGL gradients' shaders, and the TypeScript copy of the runtime that
// their React components carry. Pure strings, so the gallery, the studio and
// the registry all write the same thing.
//
// Every shader gets the same uniforms: the time, the canvas size, four colours
// and a base, a scale, a flow (how hard the shapes are pushed about), a seed
// (another variation of the same look) and a grain, drawn in the shader so it
// moves with the picture. WebGL 1, so it runs on every current browser.

const COMMON = `precision highp float;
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
`;

const BODIES = {
  // Silk: noise pushed through noise twice over, so it folds like liquid.
  flow: `float soft(vec2 p) {
  float v = 0.0; float a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v / 0.875;
}
void main() {
  vec2 p = space() * 0.9;
  float t = uTime * 0.05;
  vec2 q = vec2(soft(p + vec2(0.0, t)), soft(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(soft(p + 2.4 * uFlow * q + vec2(1.7, 9.2) + 0.6 * t), soft(p + 2.4 * uFlow * q + vec2(8.3, 2.8) - 0.5 * t));
  float f = soft(p + 2.4 * uFlow * r);
  vec3 c = uBase;
  c = mix(c, uColors[3], smoothstep(0.25, 0.6, f));
  c = mix(c, uColors[0], smoothstep(0.45, 0.8, f));
  c = mix(c, uColors[1], smoothstep(0.35, 0.9, q.y) * 0.8);
  c = mix(c, uColors[2], smoothstep(0.62, 0.92, r.x) * 0.9);
  c *= 0.8 + 0.5 * f;
  gl_FragColor = vec4(finish(c), 1.0);
}`,
  // A mesh: four soft points of colour wandering over the base.
  mesh: `vec2 point(float i, float t) {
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
}`,
  // Ribbons of silk crossing the frame, each with a sheen on its upper edge.
  waves: `void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = space();
  float t = uTime * 0.22;
  vec3 c = mix(uBase, uColors[3], smoothstep(1.1, -0.2, uv.y) * 0.75);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float y = 0.64 - fi * 0.14 + 0.12 * sin(p.x * 1.3 + t * (0.8 + fi * 0.25) + fi * 2.1) + 0.05 * sin(p.x * 3.1 - t * 1.3 + fi) + uFlow * 0.14 * (fbm(vec2(p.x * 0.9 + t * 0.4, fi * 4.0)) - 0.5);
    float wide = 0.075 + 0.03 * sin(p.x * 0.8 + t + fi);
    float d = (uv.y - y) / wide;
    float band = exp(-d * d);
    float sheen = exp(-(d - 0.5) * (d - 0.5) * 8.0);
    c = mix(c, uColors[i], band * 0.92);
    c += sheen * band * 0.2;
  }
  gl_FragColor = vec4(finish(c), 1.0);
}`,
  // Curtains of light: a bright lower edge fading upward, with rays through it.
  aurora: `void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = space();
  float t = uTime * 0.07;
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float x = p.x * 0.9 + fi * 1.7;
    float h = 0.36 + fi * 0.1 + 0.32 * (fbm(vec2(x * 0.7 + t, fi * 3.1)) - 0.5);
    float rays = noise(vec2(x * 9.0 + uFlow * 3.0 * fbm(vec2(x * 1.3 - t * 2.0, uv.y + fi)), fi * 7.0 + t * 0.5));
    float body = smoothstep(h - 0.05, h + 0.02, uv.y) * exp(-max(uv.y - h, 0.0) * 3.2);
    glow += uColors[i] * body * (0.3 + 1.1 * rays * rays);
  }
  glow += uColors[3] * 0.4 * exp(-uv.y * 3.0);
  vec3 c = uBase + (1.0 - exp(-glow * 1.5));
  gl_FragColor = vec4(finish(c), 1.0);
}`,
  // Lava: eight soft orbs that merge when they meet. Flow is their softness.
  orbs: `void main() {
  float m = min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / m;
  vec2 reach = 0.5 * uRes / m;
  float t = uTime * 0.18;
  float f = 0.0;
  vec3 col = vec3(0.0);
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 4; i++) {
      float fi = float(i) + float(j) * 4.0 + mod(uSeed, 31.0);
      vec2 o = vec2(sin(t * (0.5 + 0.09 * fi) + fi * 2.3), cos(t * (0.4 + 0.07 * fi) + fi * 1.7)) * reach * 0.85;
      float r = (0.15 + 0.05 * sin(fi * 1.3)) * uScale;
      float v = r * r / max(dot(p - o, p - o), 0.0001);
      f += v;
      col += uColors[i] * v;
    }
  }
  col /= max(f, 0.0001);
  vec3 c = mix(uBase, col, smoothstep(0.6, 0.65 + 0.7 * uFlow, f));
  c += col * smoothstep(0.08, 0.9, f) * 0.16;
  gl_FragColor = vec4(finish(c), 1.0);
}`,
};

export const SHADER_NAMES = Object.keys(BODIES);

/** The whole fragment shader for one look. */
export const fragmentOf = (name) => `${COMMON}${BODIES[name]}\n`;

/** What shows before the shader draws, and without WebGL: the colours as soft CSS spots. */
export const fallbackOf = (colours, base) => [
  `radial-gradient(at 20% 25%, ${colours[0]} 0px, transparent 55%)`,
  `radial-gradient(at 80% 20%, ${colours[1]} 0px, transparent 55%)`,
  `radial-gradient(at 70% 85%, ${colours[2]} 0px, transparent 55%)`,
  `radial-gradient(at 15% 90%, ${colours[3] || colours[0]} 0px, transparent 55%)`,
  base,
].join(', ');

// The runtime as the React components carry it: lib/library/shader-runtime.js
// with types. The tests strip the types and check it is the same code.
export const RUNTIME_TS = `type ShaderSettings = { colors: string[]; base: string; scale: number; flow: number; seed: number; grain: number; speed: number }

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
}`;
