import{a as F,i as M,j as d}from"./chunk-TQCXE7DO.mjs";import{a as k}from"./chunk-DI3CYIUS.mjs";import{a as D}from"./chunk-D7JSMWTU.mjs";import{b as u,c as v}from"./chunk-EP2SWQJT.mjs";var N=u(D());var m=u(v()),y=9,H=`
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_count;
uniform float u_spread;
uniform float u_intensity;
uniform float u_origin;
uniform float u_motes;
uniform float u_dark;
uniform vec3 u_color;
uniform vec3 u_second;
uniform vec3 u_ink;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float pick(float n) {
  return fract(sin(n * 127.1) * 43758.5453);
}

// Smooth noise along one line: the pattern of light across the fan.
float line(float x) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(pick(i), pick(i + 1.0), f);
}

// Broad beams, with finer rays inside them and a few thin bright ones.
float rays(float x, float t) {
  float wide = smoothstep(0.3, 0.7, line(x + t * 0.06) * 0.72 + 0.28 * line(x * 0.47 - t * 0.04 + 8.0));
  float mid = line(x * 3.1 + 11.0 - t * 0.09);
  float fine = line(x * 11.0 + 5.0 + t * 0.05);
  float thin = pow(line(x * 6.3 + 20.0 - t * 0.03), 6.0);
  return wide * (0.4 + 0.42 * mid + 0.3 * fine) + thin * 0.6 * (0.25 + wide);
}

// The second set: fewer, thinner.
float fewer(float x, float t) {
  float wide = smoothstep(0.42, 0.8, line(x + t * 0.06));
  float thin = pow(line(x * 5.1 + 20.0 - t * 0.03), 5.0);
  return wide * (0.5 + 0.5 * line(x * 4.3 + 2.0)) * 0.8 + thin * 0.7 * (0.25 + wide);
}

float dust(vec2 at, float cell, float t, float shift) {
  vec2 g = (at + vec2(t * 5.0, t * 7.0) * (1.0 + shift)) / cell;
  vec2 id = floor(g) + shift * 31.0;
  vec2 f = fract(g);
  float a = hash(id);
  float b = hash(id + 17.0);
  vec2 c = 0.25 + 0.5 * vec2(a, b) + 0.14 * vec2(sin(t * 0.6 + a * 6.283), cos(t * 0.5 + b * 6.283));
  float d = length(f - c) * cell;
  float size = 0.6 + 1.1 * hash(id + 5.0);
  float twinkle = 0.4 + 0.6 * sin(t * 1.1 + b * 6.283);
  return (1.0 - smoothstep(size * 0.3, size + 0.9, d)) * twinkle * step(0.45, hash(id + 9.0));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  float aspect = u_size.x / u_size.y;
  float t = u_phase;
  vec2 p = vec2(uv.x * aspect, 1.0 - uv.y);
  vec2 o = vec2((0.5 + 0.5 * u_origin) * aspect + u_origin * 0.08, -0.16);
  vec2 d = p - o;
  float r = length(d);
  float angle = atan(d.x, d.y);
  float centre = -u_origin * atan(aspect * 0.55, 1.1);

  // Place across the fan, -0.5 to 0.5, swaying a little more further down.
  float s = (angle - centre) / u_spread + 0.018 * sin(t * 0.27 + r * 1.3) + 0.01 * sin(t * 0.41 + 2.0);
  float inside = 1.0 - smoothstep(0.3, 0.58, abs(s));
  float x = s * u_count;
  float first = rays(x, t) * inside;
  float second = fewer(x * 0.83 + 37.0, t * 1.2 + 4.0) * inside;
  first = first * 0.8 + 0.2 * inside;
  float breath = 0.85 + 0.15 * sin(t * 0.5);

  float fall = exp(-r * 0.5) * smoothstep(0.0, 0.22, r);
  float source = exp(-r * 3.2) * inside;
  float a1 = (first * fall * 1.5 + source * 1.1) * breath;
  float a2 = second * sqrt(second) * fall * 1.1 * (1.0 - 0.4 * first);
  float core = pow(min(first, 1.0), 2.5) * fall * 0.9;

  float specks = (dust(gl_FragCoord.xy, 42.0, t, 0.0) + 0.7 * dust(gl_FragCoord.xy, 68.0, t, 1.0)) * u_motes;
  float speck = specks * min((first + second * 0.5) * fall * 2.4, 1.0) * (0.35 + 0.65 * u_intensity);
  float grain = (hash(gl_FragCoord.xy + 3.7) - 0.5) * 0.014;

  // Dark page: the light is added to the page. Light page: it tints it.
  vec3 glow = (u_color * a1 + u_second * a2 + mix(u_color, u_ink, 0.6) * core) * u_intensity * 1.7;
  glow += mix(u_second, u_ink, 0.5) * speck * 0.9;
  glow = clamp(glow + grain * step(0.01, a1 + a2), 0.0, 1.0);
  vec4 dark = vec4(glow, max(glow.r, max(glow.g, glow.b)));

  float t1 = clamp(a1 * u_intensity * 0.45, 0.0, 0.85);
  float t2 = clamp(a2 * u_intensity * 0.4, 0.0, 0.6);
  float t3 = clamp(speck * 0.7, 0.0, 1.0);
  float cover = clamp(t1 + t2 + t3 + grain * step(0.01, t1 + t2), 0.0, 1.0);
  vec4 light = vec4((u_color * t1 + u_second * t2 + u_color * t3) / max(t1 + t2 + t3, 0.0001) * cover, cover);

  gl_FragColor = mix(light, dark, u_dark);
}
`;function S({origin:n="left",beams:r=6,spread:i=60,speed:R=1,intensity:_=.7,color:b="var(--primary)",secondColor:z="var(--ring)",motes:L=!0,className:P,children:T}){let $=N.useRef(null),I=F(),A=N.useRef({phase:y,last:0}),p=d(Math.round(r),1,12),h=d(i,5,140),g=n==="left"?-1:n==="right"?1:0,C=M($,{fragment:H,maxDpr:.75,stillAt:y,uniforms(a){let e=A.current,l=performance.now(),x=e.last?Math.min((l-e.last)/1e3,.064):0;e.last=l,I?e.phase=y:e.phase+=x*R;let o=a("var(--background)"),s=a("var(--foreground)"),f=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];return{u_phase:e.phase,u_count:p*.5+.5,u_spread:h*Math.PI/180,u_intensity:d(_),u_origin:g,u_motes:L?1:0,u_dark:f(o)<f(s)?1:0,u_color:a(b),u_second:a(z),u_ink:s}}},[n,r,i,R,_,b,z,L]),w;if(!C){let a=`${g<0?"-4%":g>0?"104%":"50%"} -18%`,e=180+g*42,l=[];for(let o=0;o<p;o++){let s=e-h/2+(o+.5)/p*h,f=h/p*(o%2?.42:.3),c=Math.round(d(_)*(o%3===0?42:30));l.push(`transparent ${(s-f).toFixed(1)}deg`,`color-mix(in oklab, ${b} ${c}%, transparent) ${s.toFixed(1)}deg`,`transparent ${(s+f).toFixed(1)}deg`)}let x=`radial-gradient(circle at ${a}, var(--background) 10%, transparent 85%)`;w={backgroundImage:`conic-gradient(from 0deg at ${a}, ${l.join(", ")})`,maskImage:x,WebkitMaskImage:x}}return(0,m.jsxs)("div",{className:k("relative isolate overflow-hidden bg-background",P),children:[w?(0,m.jsx)("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 -z-10",style:w}):null,(0,m.jsx)("canvas",{ref:$,"aria-hidden":"true",className:k("pointer-events-none absolute inset-0 -z-10 size-full",!C&&"hidden")}),T]})}var t=u(v()),E=["Pricing","Security","Contact"];function j({thumb:n,...r}){return n?(0,t.jsx)(S,{...r}):(0,t.jsx)(S,{...r,className:"grid items-end px-6 pt-20 pb-8",children:(0,t.jsxs)("div",{className:"mx-auto w-full max-w-5xl",children:[(0,t.jsxs)("div",{className:"flex flex-col gap-8 md:flex-row md:items-end md:justify-between",children:[(0,t.jsxs)("div",{className:"max-w-xl",children:[(0,t.jsx)("h2",{className:"text-display font-pack-display tracking-display text-balance",children:"Open tomorrow with a full diary"}),(0,t.jsx)("p",{className:"mt-4 max-w-[44ch] text-body text-muted-foreground",children:"Set Harbor up this afternoon. Your patients can book tonight."})]}),(0,t.jsx)("a",{href:"#start",className:"inline-flex h-11 shrink-0 items-center self-start rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:self-auto",children:"Set up your clinic"})]}),(0,t.jsxs)("div",{className:"mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border pt-6 text-sm text-muted-foreground",children:[(0,t.jsx)("span",{className:"font-medium text-foreground",children:"Harbor"}),(0,t.jsx)("ul",{className:"flex flex-wrap gap-x-6 gap-y-2",children:E.map(i=>(0,t.jsx)("li",{children:(0,t.jsx)("a",{href:`#${i.toLowerCase()}`,className:"rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:i})},i))})]})]})})}export{j as default};
