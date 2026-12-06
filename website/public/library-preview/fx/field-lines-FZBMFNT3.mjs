import{a as C,i as H,j as d}from"./chunk-UPA5SK2L.mjs";import{a as N}from"./chunk-3NIA5UDJ.mjs";import{a as B}from"./chunk-3QU6OLRX.mjs";import{b as f,c as b}from"./chunk-ZMZEF7OO.mjs";var m=f(B());var h=f(b()),z=148,K=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_reach;
uniform float u_grain;
uniform float u_glow;
uniform float u_third;
uniform float u_calm;
uniform vec2 u_a;
uniform vec2 u_b;
uniform vec2 u_c;
uniform vec3 u_page;
uniform vec3 u_low;
uniform vec3 u_high;
uniform vec3 u_ink;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1173));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

// The grain the strokes are smeared from: one value per small square. The
// walk along the field does the smoothing.
float grain(vec2 p) {
  return hash(floor(p));
}

// The field at a point, in pixels: out of the first pole, into the second,
// out of the third.
vec2 field(vec2 x) {
  vec2 a = x - u_a;
  vec2 b = x - u_b;
  vec2 c = x - u_c;
  float soft = u_size.y * u_size.y * 0.0004;
  return a / (dot(a, a) + soft) - b / (dot(b, b) + soft) + u_third * c / (dot(c, c) + soft);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 here = field(frag);

  // Walk the field both ways from this pixel, weighting the near end more,
  // so each bright grain becomes a stroke that tapers at both ends. The path
  // is a short curve: the direction here, bending toward the direction found
  // at each end, which follows the field closely over so short a reach.
  vec2 d0 = normalize(here);
  vec2 d1 = normalize(field(frag + d0 * u_reach)) - d0;
  vec2 d2 = normalize(field(frag - d0 * u_reach)) - d0;
  // Each sample is nudged by under half a grain, a different way each time,
  // so the square edges of the grain average out into soft strokes.
  vec2 nudge = (vec2(hash(frag + 3.7), hash(frag.yx + 9.1)) - 0.5) * 0.7;
  vec2 turned = vec2(-nudge.y, nudge.x);
  float sum = grain(frag / u_grain);
  float weight = 1.0;
  for (int i = 1; i <= 8; i++) {
    float k = float(i) / 8.0;
    float w = 1.0 - k * 0.86;
    float s = k * u_reach;
    vec2 fore = frag + (d0 + d1 * (0.5 * k)) * s;
    vec2 back = frag - (d0 + d2 * (0.5 * k)) * s;
    sum += w * (grain(fore / u_grain + nudge) + grain(back / u_grain - nudge));
    weight += 2.0 * w;
    nudge = turned;
    turned = vec2(-nudge.y, nudge.x);
  }
  float v = sum / weight;
  float stroke = smoothstep(0.505, 0.635, v);
  stroke = stroke * 0.85 + 0.22 * smoothstep(0.45, 0.56, v);

  // Field strength, on a scale that still tells weak from weaker.
  float mag = length(here) * u_size.y;
  float tone = clamp(log(mag * 0.8 + 0.0001) / 2.3, 0.0, 1.0);

  vec2 centred = (frag - 0.5 * u_size) / u_size.y;
  float quiet = 1.0 - u_calm * exp(-(centred.x * centred.x / 0.5 + centred.y * centred.y / 0.11));
  float edge = 1.0 - 0.35 * dot(centred, centred);

  vec2 da = (frag - u_a) / u_size.y;
  vec2 db = (frag - u_b) / u_size.y;
  vec2 dc = (frag - u_c) / u_size.y;
  float ra = dot(da, da);
  float rb = dot(db, db);
  float rc = dot(dc, dc);
  float bloom = exp(-ra * 170.0) + exp(-rb * 170.0) + u_third * exp(-rc * 170.0);
  float haze = 0.012 / (ra + 0.02) + 0.012 / (rb + 0.02) + u_third * 0.012 / (rc + 0.02);
  float core = exp(-ra * 2600.0) + exp(-rb * 2600.0) + u_third * exp(-rc * 2600.0);

  float lum = dot(u_page, vec3(0.2126, 0.7152, 0.0722));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  float run = smoothstep(0.42, 0.88, tone);
  vec3 tint = mix(u_low, u_high, run);
  // Keep the middle of the run from going grey.
  tint = mix(vec3(dot(tint, vec3(0.2126, 0.7152, 0.0722))), tint, 1.0 + 1.3 * run * (1.0 - run));
  float amount = stroke * (0.4 + 0.75 * tone) * quiet * edge;

  vec3 lit = u_page + tint * amount * 0.95;
  lit += u_low * haze * 0.35 * u_glow * quiet;
  lit += u_high * bloom * 0.4 * u_glow;
  lit += u_ink * core * 0.6 * min(u_glow, 1.0);

  vec3 inked = mix(u_page, tint, clamp(amount * 0.9, 0.0, 1.0));
  inked = mix(inked, u_high, clamp((bloom * 0.7 + core) * u_glow, 0.0, 1.0));

  vec3 col = mix(inked, lit, dark);
  col += (hash(frag + 17.0) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}
`;function M({poles:g=3,streak:p=34,fineness:i=.6,speed:l=1,glow:_=1,color:w="var(--primary)",poleColor:v="var(--ring)",pointerPole:R=!0,calm:L=.5,className:X,children:Y}){let x=m.useRef(null),y=C(),E=m.useRef({phase:z,last:0,x:.5,y:.5,toX:.5,toY:.5,follow:0,inside:!1});m.useEffect(()=>{if(y)return;let o=E.current,e=s=>{let a=x.current?.getBoundingClientRect();if(!a||!a.width||!a.height)return;let c=(s.clientX-a.left)/a.width,u=(s.clientY-a.top)/a.height;o.inside=c>=0&&u>=0&&c<=1&&u<=1,o.inside&&(o.toX=c,o.toY=1-u)},r=()=>{o.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",r),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",r),o.inside=!1}},[y]);let F=H(x,{fragment:K,maxDpr:1.5,stillAt:z,uniforms(o){let e=E.current,r=x.current,s=r?.width||1,a=r?.height||1,c=r&&r.clientWidth?s/r.clientWidth:1,u=performance.now(),k=e.last?Math.min((u-e.last)/1e3,.064):0;if(e.last=u,y)e.phase=z,e.follow=0;else{e.phase+=k*l,e.follow<.02&&e.inside&&(e.x=e.toX,e.y=e.toY);let q=1-Math.exp(-k*6);e.x+=(e.toX-e.x)*q,e.y+=(e.toY-e.y)*q,e.follow+=((e.inside&&R?1:0)-e.follow)*(1-Math.exp(-k*3))}let n=e.phase,P=e.follow*e.follow*(3-2*e.follow),S=.5+.3*Math.cos(n*.21)+.05*Math.sin(n*.53),$=.5+.27*Math.sin(n*.26+.4),G=.5+.31*Math.cos(n*.17+3.3),I=.5+.26*Math.sin(n*.23+3)+.05*Math.cos(n*.47),W=.5+.36*Math.sin(n*.13+1.2),D=.5+.3*Math.cos(n*.19+5.1),j=d(i);return{u_reach:d(p,6,90)*c/2,u_grain:(3.6-2.4*j)*c,u_glow:d(_,0,1.5),u_third:g===3?1:0,u_calm:d(L),u_a:[(S+(e.x-S)*P)*s,($+(e.y-$)*P)*a],u_b:[G*s,I*a],u_c:[W*s,D*a],u_page:o("var(--background)"),u_low:o(w),u_high:o(v),u_ink:o("var(--foreground)")}}},[g,p,i,l,_,w,v,R,L]),T=Math.round(d(_,0,1.5)*34),A={backgroundImage:[`radial-gradient(30% 38% at 26% 34%, color-mix(in oklab, ${v} ${T}%, transparent), transparent 70%)`,`radial-gradient(30% 38% at 74% 66%, color-mix(in oklab, ${v} ${T}%, transparent), transparent 70%)`,`repeating-linear-gradient(118deg, color-mix(in oklab, ${w} 26%, transparent) 0 1px, transparent 1px 7px)`].join(", ")};return(0,h.jsxs)("div",{className:N("relative isolate overflow-hidden bg-background",X),children:[!F&&(0,h.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:A}),(0,h.jsx)("canvas",{ref:x,"aria-hidden":"true",className:N("absolute inset-0 -z-10 size-full",!F&&"hidden")}),Y]})}var t=f(b()),O=["Pricing","Security","Contact"];function J(g){let{thumb:p,...i}=g;return p?(0,t.jsx)(M,{...i,streak:(i.streak??34)*1.4,fineness:Math.max(0,(i.fineness??.6)-.3),calm:0,className:"size-full"}):(0,t.jsx)(M,{...i,calm:0,className:"grid items-end px-6 pt-24 pb-8",children:(0,t.jsxs)("div",{className:"mx-auto w-full max-w-5xl",children:[(0,t.jsxs)("div",{className:"flex flex-col gap-6 rounded-card border border-border bg-card p-6 sm:p-9 md:flex-row md:items-center md:justify-between",children:[(0,t.jsxs)("div",{className:"max-w-xl",children:[(0,t.jsx)("h2",{className:"text-title font-pack-display tracking-display text-balance",children:"Pull tomorrow's diary into shape"}),(0,t.jsx)("p",{className:"mt-3 max-w-[46ch] text-body text-muted-foreground",children:"Set Harbor up this afternoon and patients can book tonight. Move the pointer and a pole follows it."})]}),(0,t.jsx)("a",{href:"#start",className:"inline-flex h-11 shrink-0 items-center self-start rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:self-auto",children:"Set up your clinic"})]}),(0,t.jsxs)("div",{className:"mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-card border border-border bg-card px-6 py-4 text-sm text-muted-foreground",children:[(0,t.jsx)("span",{className:"font-medium text-foreground",children:"Harbor"}),(0,t.jsx)("ul",{className:"flex flex-wrap gap-x-6 gap-y-2",children:O.map(l=>(0,t.jsx)("li",{children:(0,t.jsx)("a",{href:`#${l.toLowerCase()}`,className:"rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:l})},l))})]})]})})}export{J as default};
