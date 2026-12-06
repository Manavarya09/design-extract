import{a as M,i as z,j as n}from"./chunk-UPA5SK2L.mjs";import{a as k}from"./chunk-3NIA5UDJ.mjs";import{a as P}from"./chunk-3QU6OLRX.mjs";import{b as u,c as x}from"./chunk-ZMZEF7OO.mjs";var f=u(P());var m=u(x()),N=31,F=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_scale;
uniform float u_density;
uniform float u_curl;
uniform float u_glow;
uniform float u_stir;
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
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float s = 0.5 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 11.7;
  s += 0.3 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 11.7;
  return s + 0.2 * noise(p);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  float aspect = u_size.x / u_size.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float t = u_phase;

  // The pointer turns the water around itself, most at the middle.
  vec2 m = vec2((u_at.x - 0.5) * aspect, u_at.y - 0.5);
  vec2 d = p - m;
  float turn = u_stir * 2.6 * exp(-dot(d, d) * 9.0);
  float ct = cos(turn);
  float st = sin(turn);
  p = m + vec2(ct * d.x - st * d.y, st * d.x + ct * d.y);

  // The water: each pass bends the page by the pass before it, turned a
  // little each time, which is what makes a plume curl over and fold.
  vec2 s = p * 2.1 / u_scale + vec2(0.015 * t, 0.03 * t);
  vec2 w = s;
  for (int i = 1; i < 6; i++) {
    float fi = float(i);
    w += u_curl * (0.62 / fi) * vec2(
      sin(fi * 1.7 * w.y + t * 0.11 * (1.0 + 0.3 * fi) + fi * 1.9),
      cos(fi * 1.5 * w.x - t * 0.09 * (1.0 + 0.2 * fi) + fi * 2.7));
    w = mat2(0.955, 0.296, -0.296, 0.955) * w;
  }

  // The ink is carried by the water.
  float f = fbm(w * 0.9 + vec2(3.1, 7.7));
  float cut = mix(0.74, 0.36, u_density);
  float ink = smoothstep(cut, cut + 0.24, f);

  // Which ink. A thin strip of clear water is left where the two meet.
  float g = noise(w * 0.8 + vec2(41.3, 17.9) + 0.02 * t) - 0.5 + 0.12 * sin(w.x * 1.1 - w.y * 0.7 + 1.0);
  float which = smoothstep(-0.01, 0.01, g);
  ink *= mix(0.04, 1.0, smoothstep(0.004, 0.06, abs(g)));

  // Layers inside the plume, following its own folds.
  float strands = 0.5 + 0.5 * sin(f * 84.0 + w.x * 1.3 + g * 9.0);
  strands = strands * strands * (3.0 - 2.0 * strands);
  float core = smoothstep(cut, cut + 0.5, f);
  float body = pow(ink, 1.4) * (0.42 + 0.72 * core) * mix(1.0, 0.45 + 0.7 * strands, 0.45);
  float thin = 4.0 * ink * (1.0 - ink);
  float rim = thin * thin * (0.45 + 0.55 * strands);

  // A fainter, softer layer further down in the water.
  float deep = noise(w * 0.45 + vec2(9.4, 2.2)) * 0.65 + noise(w * 1.1 + vec2(1.2, 30.5)) * 0.35;
  deep = smoothstep(cut - 0.08, cut + 0.3, deep) * (1.0 - ink);
  float deepWhich = smoothstep(-0.15, 0.15, g + 0.1);

  vec3 tone = mix(u_first, u_second, which);
  vec3 under = mix(u_first, u_second, deepWhich);
  float lum = dot(u_page, vec3(0.299, 0.587, 0.114));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  // On a dark page ink is light added to the page; on a light page it is
  // pigment taken out of it.
  vec3 lit = under * deep * 0.2 + tone * (body * 0.92 + thin * 0.16) + (tone * 0.75 + 0.25) * rim * u_glow * 0.85;
  vec3 onDark = 1.0 - (1.0 - u_page) * (1.0 - clamp(lit, 0.0, 1.0));
  vec3 pigment = tone * tone * (0.55 + 0.45 * tone);
  float held = clamp(body * 0.8 + thin * 0.12 + rim * u_glow * 0.3, 0.0, 1.0);
  vec3 onLight = u_page * mix(vec3(1.0), under, deep * 0.3) * mix(vec3(1.0), pigment, held);
  vec3 col = mix(onLight, onDark, dark);

  col += (hash(gl_FragCoord.xy + floor(u_time * 24.0) * 5.17) - 0.5) * 0.014;
  gl_FragColor = vec4(col, 1.0);
}
`;function $({speed:d=1,scale:l=1,density:s=.55,curl:R=1,color:p="var(--primary)",secondColor:h="var(--ring)",glow:E=.7,stir:v=!0,className:L,children:B}){let _=f.useRef(null),b=M(),I=f.useRef({phase:N,last:0,x:.5,y:.5,pull:0,toX:.5,toY:.5,inside:!1});f.useEffect(()=>{if(b||!v)return;let o=I.current,e=r=>{let i=_.current?.getBoundingClientRect();if(!i||!i.width||!i.height)return;let w=(r.clientX-i.left)/i.width,y=(r.clientY-i.top)/i.height;o.inside=w>=0&&y>=0&&w<=1&&y<=1,o.inside&&(o.toX=w,o.toY=1-y)},c=()=>{o.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",c),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",c),o.inside=!1}},[b,v]);let T=z(_,{fragment:F,maxDpr:.75,stillAt:N,uniforms(o){let e=I.current,c=performance.now(),r=e.last?Math.min((c-e.last)/1e3,.064):0;if(e.last=c,b)e.phase=N,e.pull=0;else{e.phase+=r*d;let i=1-Math.exp(-r*4);e.pull<.02&&e.inside&&(e.x=e.toX,e.y=e.toY),e.x+=(e.toX-e.x)*i,e.y+=(e.toY-e.y)*i,e.pull+=((e.inside&&v?1:0)-e.pull)*(1-Math.exp(-r*2.2))}return{u_phase:e.phase,u_scale:n(l,.3,4),u_density:n(s),u_curl:n(R,0,2),u_glow:n(E),u_stir:e.pull,u_at:[e.x,e.y],u_page:o("var(--background)"),u_first:o(p),u_second:o(h)}}},[d,l,s,R,p,h,E,v]),g=`${Math.round(30+n(s)*50)}%`,a=Math.round(n(l,.3,4)*46),A=[`radial-gradient(${a}% ${a+16}% at 16% 26%, color-mix(in oklab, ${p} ${g}, transparent), transparent 70%)`,`radial-gradient(${a+8}% ${a}% at 82% 78%, color-mix(in oklab, ${p} ${g}, transparent), transparent 72%)`,`radial-gradient(${a-6}% ${a+10}% at 78% 16%, color-mix(in oklab, ${h} ${g}, transparent), transparent 68%)`,`radial-gradient(${a}% ${a-4}% at 24% 88%, color-mix(in oklab, ${h} ${g}, transparent), transparent 68%)`].join(", ");return(0,m.jsxs)("div",{className:k("relative isolate overflow-hidden bg-background",L),children:[(0,m.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:{backgroundImage:A}}),(0,m.jsx)("canvas",{ref:_,"aria-hidden":"true",className:k("absolute inset-0 -z-10 size-full",!T&&"hidden")}),B]})}var t=u(x());function S(d){let{thumb:l,...s}=d;return l?(0,t.jsx)($,{...s,className:"size-full"}):(0,t.jsx)($,{...s,className:"grid place-items-center px-6 py-20 text-center",children:(0,t.jsxs)("div",{className:"relative max-w-2xl",children:[(0,t.jsx)("div",{"aria-hidden":"true",className:"absolute -inset-x-16 -inset-y-12 -z-10 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--background)_92%,transparent),color-mix(in_oklab,var(--background)_78%,transparent)_55%,transparent)]"}),(0,t.jsx)("p",{className:"text-sm font-medium text-muted-foreground",children:"Harbor for clinics"}),(0,t.jsx)("h2",{className:"mt-3 text-display font-pack-display tracking-display text-balance",children:"Every empty slot finds a patient"}),(0,t.jsx)("p",{className:"mx-auto mt-4 max-w-[44ch] text-body text-muted-foreground",children:"When someone cancels, the waiting list is offered the slot within a minute. Move the pointer to stir the ink."}),(0,t.jsxs)("div",{className:"mt-7 flex flex-wrap items-center justify-center gap-3",children:[(0,t.jsx)("a",{href:"#start",className:"inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"Start a trial"}),(0,t.jsx)("a",{href:"#tour",className:"inline-flex h-11 items-center rounded-button border border-input bg-background px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"See the waiting list"})]})]})})}export{S as default};
