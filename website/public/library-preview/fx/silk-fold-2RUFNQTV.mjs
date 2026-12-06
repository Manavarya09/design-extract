import{a as y,i as w,j as a}from"./chunk-UPA5SK2L.mjs";import{a as m}from"./chunk-3NIA5UDJ.mjs";import{a as T}from"./chunk-3QU6OLRX.mjs";import{b as r,c}from"./chunk-ZMZEF7OO.mjs";var v=r(T());var l=r(c()),g=12,A=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_folds;
uniform float u_angle;
uniform float u_sheen;
uniform float u_depth;
uniform float u_grain;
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

// The height of the cloth. c.x runs along the folds, c.y across them. Every
// moving term is a wave in c.x, so the motion travels along the fold.
float cloth(vec2 c, float t) {
  float v = c.y + 0.085 * sin(c.x * 1.9 - t * 0.5) + 0.04 * sin(c.x * 4.3 - t * 0.83 + c.y * 2.4);
  float a = v * u_folds * 3.1416 + 0.8 * sin(c.x * 0.9 - t * 0.31);
  // Leaning the wave makes one side of each fold steep, as if it tucks under.
  float h = sin(a + 0.5 * sin(a + 0.4));
  h += 0.42 * sin(a * 2.17 + 1.3 + 0.9 * sin(c.x * 1.4 - t * 0.44));
  h += 0.16 * sin(a * 4.6 - c.x * 2.3 + t * 0.6);
  // A second set of folds lying slightly across the first, so folds meet
  // and part the way draped cloth does.
  float b = (c.y * 0.93 - c.x * 0.37) * u_folds * 3.1416 * 0.71 + 2.1 + 0.6 * sin(c.x * 1.1 - t * 0.37);
  h += 0.55 * sin(b + 0.5 * sin(b)) * (0.6 + 0.4 * sin(c.x * 0.8 + 1.0 - t * 0.2));
  return h;
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_size) / u_size.y;
  float ca = cos(u_angle);
  float sa = sin(u_angle);
  vec2 c = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  float t = u_phase;

  float e = 0.003;
  float h = cloth(c, t);
  float hx = (cloth(c + vec2(e, 0.0), t) - h) / e;
  float hy = (cloth(c + vec2(0.0, e), t) - h) / e;
  float steep = (0.35 + 0.75 * u_depth) / (u_folds * 3.1416);
  vec3 n = normalize(vec3(-hx * steep, -hy * steep, 1.0));

  // A soft light from up and to one side of the folds.
  vec3 light = normalize(vec3(0.25, 0.62, 0.74));
  float facing = dot(n, light);
  vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));
  float nh = clamp(dot(n, halfway), 0.0, 1.0);
  float broad = pow(nh, 14.0);
  float line = pow(nh, 160.0);
  float valley = smoothstep(-1.9, 0.2, h);
  float shade = mix(1.0, valley, 0.25 + 0.6 * u_depth);
  // A weaker light from the far side, so the shaded slopes are not flat.
  float back = pow(clamp(dot(n, normalize(vec3(-0.2, -0.72, 0.5))), 0.0, 1.0), 3.0);

  // Two-tone cloth: it runs from one colour to the other across the sheet,
  // and turns toward the second colour where a fold faces the light.
  float across = c.y * 1.25 + 0.5;
  float k = clamp(across + (facing - 0.72) * 1.2, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  vec3 tint = mix(u_first, u_second, k);

  // Threads: fine lines along the cloth, and slubs that run with them.
  float px = 1.0 / u_size.y;
  float weave = sin(c.y / px * 1.9) * sin(c.x / px * 0.55);
  float slub = noise(vec2(c.x * 14.0, c.y * 520.0)) - 0.5;
  float thread = (weave * 0.14 + slub * 0.9) * u_grain;

  float lum = dot(u_page, vec3(0.299, 0.587, 0.114));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  // On a dark page the cloth is deep and the light picks it out; on a light
  // page it is pale and the folds are drawn by their shadows.
  float wrap = clamp(facing * 0.62 + 0.38, 0.0, 1.0);
  float level = (0.06 + 0.94 * pow(wrap, 2.4)) * shade;
  level *= 1.0 + thread * 0.5;
  vec3 onDark = mix(u_page, tint, clamp(level, 0.0, 1.0) * 0.95);
  onDark += u_first * back * 0.14 * shade;
  onDark += (tint * 0.5 + 0.5) * (broad * 0.2 + line * 1.1) * u_sheen * shade * (1.0 + thread);
  float ink = clamp((1.0 - level) * 0.8 + 0.12 + thread * 0.1, 0.0, 1.0);
  vec3 onLight = mix(u_page, tint * mix(1.0, 0.62, (1.0 - level) * (1.0 - 0.5 * back)), ink);
  onLight = mix(onLight, mix(u_page, vec3(1.0), 0.7), clamp((broad * 0.3 + line * 0.9) * u_sheen, 0.0, 1.0));
  vec3 col = mix(onLight, onDark, dark);

  col += (hash(gl_FragCoord.xy + floor(u_time * 24.0) * 5.17) - 0.5) * 0.012;
  gl_FragColor = vec4(col, 1.0);
}
`;function x({speed:s=1,folds:n=3,angle:t=28,sheen:d=.7,depth:f=.7,color:u="var(--primary)",secondColor:h="var(--ring)",grain:_=.3,className:N,children:z}){let b=v.useRef(null),R=y(),F=v.useRef({phase:g,last:0}),M=w(b,{fragment:A,maxDpr:1,stillAt:g,uniforms(p){let o=F.current,k=performance.now(),P=o.last?Math.min((k-o.last)/1e3,.064):0;return o.last=k,R?o.phase=g:o.phase+=P*s,{u_phase:o.phase,u_folds:a(n,1,12),u_angle:t*Math.PI/180,u_sheen:a(d),u_depth:a(f),u_grain:a(_),u_page:p("var(--background)"),u_first:p(u),u_second:p(h)}}},[s,n,t,d,f,u,h,_]),i=Math.round(100/a(n,1,12)),S=Math.round(25+a(f)*45),$=[`repeating-linear-gradient(${180-t}deg, transparent 0%, color-mix(in oklab, var(--background) ${S}%, transparent) ${i*.45}%, transparent ${i*.6}%, color-mix(in oklab, var(--foreground) ${Math.round(a(d)*22)}%, transparent) ${i*.8}%, transparent ${i}%)`,`linear-gradient(${180-t}deg, color-mix(in oklab, ${h} 70%, var(--background)), color-mix(in oklab, ${u} 70%, var(--background)))`].join(", ");return(0,l.jsxs)("div",{className:m("relative isolate overflow-hidden bg-background",N),children:[(0,l.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:{backgroundImage:$}}),(0,l.jsx)("canvas",{ref:b,"aria-hidden":"true",className:m("absolute inset-0 -z-10 size-full",!M&&"hidden")}),z]})}var e=r(c());function L(s){let{thumb:n,...t}=s;return n?(0,e.jsx)(x,{...t,className:"size-full"}):(0,e.jsx)(x,{...t,className:"grid place-items-center px-6 py-20",children:(0,e.jsxs)("figure",{className:"w-full max-w-xl rounded-card border border-border bg-[color-mix(in_oklab,var(--card)_90%,transparent)] p-8 shadow-[0_24px_80px_-24px_color-mix(in_oklab,var(--primary)_55%,transparent)] backdrop-blur-md sm:p-10",children:[(0,e.jsx)("div",{"aria-hidden":"true",className:"h-1 w-12 rounded-full bg-[linear-gradient(90deg,var(--primary),var(--ring))]"}),(0,e.jsx)("blockquote",{className:"mt-6 text-title font-pack-heading text-balance text-foreground",children:"We stopped phoning people to fill cancelled slots. Harbor offers them to the waiting list and the diary closes up by itself."}),(0,e.jsxs)("figcaption",{className:"mt-6 flex items-center gap-3 text-sm",children:[(0,e.jsx)("span",{"aria-hidden":"true",className:"grid size-10 shrink-0 place-items-center rounded-full bg-primary font-medium text-primary-foreground",children:"MO"}),(0,e.jsxs)("span",{children:[(0,e.jsx)("span",{className:"block font-medium text-foreground",children:"Maren Okafor"}),(0,e.jsx)("span",{className:"block text-muted-foreground",children:"Practice manager, Quayside Physio"})]})]})]})})}export{L as default};
