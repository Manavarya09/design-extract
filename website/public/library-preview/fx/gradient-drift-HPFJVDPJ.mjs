import{a as M,i as G,j as n}from"./chunk-TQCXE7DO.mjs";import{a as w}from"./chunk-DI3CYIUS.mjs";import{a as L}from"./chunk-D7JSMWTU.mjs";import{b as c,c as g}from"./chunk-EP2SWQJT.mjs";var f=c(L());var d=c(g()),y=20,X=`
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_scale;
uniform float u_intensity;
uniform float u_grain;
uniform float u_pull;
uniform float u_dark;
uniform vec2 u_at;
uniform vec3 u_page;
uniform vec3 u_first;
uniform vec3 u_second;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.5 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 17.0;
  v += 0.25 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.01 + 9.0;
  v += 0.125 * noise(p);
  return v / 0.875;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  float aspect = u_size.x / u_size.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float t = u_phase;

  // The pointer draws the nearby part of the picture toward itself.
  vec2 m = vec2((u_at.x - 0.5) * aspect, u_at.y - 0.5);
  vec2 toward = m - p;
  vec2 s = (p - toward * exp(-dot(toward, toward) * 3.5) * u_pull) / u_scale;

  // The plane is bent by slow noise, then the colour fields are read from the
  // bent plane, so they fold over each other like cloth instead of sliding.
  vec2 q = vec2(fbm(s * 1.1 + vec2(0.0, t * 0.12)), fbm(s * 1.1 + vec2(5.2, 1.3) - vec2(t * 0.1, 0.0)));
  vec2 w = s + 1.5 * (q - 0.5);
  float f = fbm(w * 1.25 + vec2(t * 0.05, -t * 0.04));
  float g = fbm(w * 0.9 + vec2(7.1, 3.3) + q * 0.8 - vec2(0.0, t * 0.03));
  // Value noise keeps to the middle of its range; spread it out.
  f = clamp((f - 0.5) * 2.1 + 0.5, 0.0, 1.0);
  g = clamp((g - 0.5) * 2.1 + 0.5, 0.0, 1.0);
  float a = smoothstep(0.45, 0.85, f);
  float b = (1.0 - 0.8 * a) * smoothstep(0.45, 0.8, g);

  // Fine bright creases that follow the folds.
  float band = f * 7.0 + q.x * 3.0;
  float crease = 1.0 - smoothstep(0.0, 0.07, abs(fract(band) - 0.5));
  crease *= smoothstep(0.05, 0.5, a + b) * (0.35 + 0.65 * noise(w * 3.0 + t * 0.1));
  // A soft sheen on one side of every fold, which is what gives it depth.
  float sheen = smoothstep(0.5, 1.0, fract(band + 0.5));

  // Quieter behind the middle, where the words usually are.
  float calm = 1.0 - 0.4 * exp(-(p.x * p.x / 0.5 + p.y * p.y / 0.12));
  float k = u_intensity * calm;

  vec3 edge = mix(u_second, u_first, smoothstep(0.1, 0.5, a));
  // On a dark page the colour is light added to it; on a light page it is a tint.
  vec3 glow = u_first * a * (0.35 + 0.65 * a) * 0.9 * k;
  glow += u_second * b * (0.3 + 0.7 * sheen) * (0.35 + 0.65 * g) * 0.85 * k;
  glow += u_first * sheen * a * 0.35 * k;
  glow += (edge + 0.15) * crease * 0.75 * k;
  vec3 lit = 1.0 - (1.0 - u_page) * (1.0 - clamp(glow, 0.0, 1.0));
  vec3 tint = mix(u_page, u_first, a * 0.62 * k);
  tint = mix(tint, u_second, b * 0.42 * k);
  tint = mix(tint, u_first, sheen * a * 0.18 * k);
  tint = mix(tint, edge, crease * 0.3 * k);
  vec3 col = mix(tint, lit, u_dark);

  float n = hash(gl_FragCoord.xy + floor(u_time * 20.0) * 7.0) - 0.5;
  col += n * (0.008 + u_grain * 0.1);
  gl_FragColor = vec4(col, 1.0);
}
`;function k({speed:m=1,scale:r=1,intensity:p=.8,color:h="var(--primary)",secondColor:v="var(--ring)",grain:$=.25,pointer:N=.5,className:z,children:T}){let x=f.useRef(null),b=M(),R=f.useRef({phase:y,last:0,x:.5,y:.5,pull:0,toX:.5,toY:.5,inside:!1});f.useEffect(()=>{if(b)return;let i=R.current,e=s=>{let t=x.current?.getBoundingClientRect();if(!t||!t.width||!t.height)return;let l=(s.clientX-t.left)/t.width,_=(s.clientY-t.top)/t.height;i.inside=l>=0&&_>=0&&l<=1&&_<=1,i.inside&&(i.toX=l,i.toY=1-_)},u=()=>{i.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",u),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",u),i.inside=!1}},[b]);let P=G(x,{fragment:X,maxDpr:.6,stillAt:y,uniforms(i){let e=R.current,u=performance.now(),s=e.last?Math.min((u-e.last)/1e3,.064):0;if(e.last=u,b)e.phase=y,e.pull=0;else{e.phase+=s*m*1.6;let l=1-Math.exp(-s*3);e.pull<.02&&e.inside&&(e.x=e.toX,e.y=e.toY),e.x+=(e.toX-e.x)*l,e.y+=(e.toY-e.y)*l,e.pull+=((e.inside?1:0)-e.pull)*(1-Math.exp(-s*2.5))}let t=i("var(--background)");return{u_phase:e.phase,u_scale:n(r,.3,4),u_intensity:n(p),u_grain:n($),u_pull:e.pull*n(N)*.55,u_at:[e.x,e.y],u_page:t,u_dark:t[0]*.2126+t[1]*.7152+t[2]*.0722<.4?1:0,u_first:i(h),u_second:i(v)}}},[m,r,p,h,v,$,N]),E=`${Math.round(n(p)*62)}%`,D=`${Math.round(n(p)*48)}%`,o=Math.round(n(r,.3,4)*60),F=[`radial-gradient(${o}% ${o+10}% at 10% 18%, color-mix(in oklab, ${h} ${E}, transparent), transparent 72%)`,`radial-gradient(${o}% ${o+15}% at 86% 84%, color-mix(in oklab, ${h} ${E}, transparent), transparent 72%)`,`radial-gradient(${o-5}% ${o+5}% at 88% 10%, color-mix(in oklab, ${v} ${D}, transparent), transparent 70%)`,`radial-gradient(${o-5}% ${o+5}% at 14% 92%, color-mix(in oklab, ${v} ${D}, transparent), transparent 70%)`].join(", ");return(0,d.jsxs)("div",{className:w("relative isolate overflow-hidden bg-background",z),children:[(0,d.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:{backgroundImage:F}}),(0,d.jsx)("canvas",{ref:x,"aria-hidden":"true",className:w("absolute inset-0 -z-10 size-full",!P&&"hidden")}),T]})}var a=c(g());function Y({thumb:m,...r}){return m?(0,a.jsx)(k,{...r}):(0,a.jsx)(k,{...r,className:"grid place-items-center px-6 py-20 text-center",children:(0,a.jsxs)("div",{className:"max-w-2xl",children:[(0,a.jsx)("p",{className:"text-sm font-medium text-muted-foreground",children:"Harbor for clinics"}),(0,a.jsx)("h2",{className:"mt-3 text-display font-pack-display tracking-display text-balance",children:"Booking that runs itself"}),(0,a.jsx)("p",{className:"mx-auto mt-4 max-w-[44ch] text-body text-muted-foreground",children:"Patients book online, get a reminder the day before, and the waiting list fills any gap."}),(0,a.jsxs)("div",{className:"mt-7 flex flex-wrap items-center justify-center gap-3",children:[(0,a.jsx)("a",{href:"#start",className:"inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"Start a trial"}),(0,a.jsx)("a",{href:"#tour",className:"inline-flex h-11 items-center rounded-button border border-input bg-background px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"Take the tour"})]})]})})}export{Y as default};
