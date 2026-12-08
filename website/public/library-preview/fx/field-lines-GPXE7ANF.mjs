import{a as S,i as H,j as x}from"./chunk-UPA5SK2L.mjs";import{a as y}from"./chunk-3NIA5UDJ.mjs";import{a as $}from"./chunk-3QU6OLRX.mjs";import{b as u,c as v}from"./chunk-ZMZEF7OO.mjs";var f=u($());var m=u(v()),k=148,B=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_reach;
uniform float u_grain;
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
  float core = exp(-ra * 2600.0) + exp(-rb * 2600.0) + u_third * exp(-rc * 2600.0);

  float lum = dot(u_page, vec3(0.2126, 0.7152, 0.0722));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  float run = smoothstep(0.42, 0.88, tone);
  vec3 tint = mix(u_low, u_high, run);
  // Keep the middle of the run from going grey.
  tint = mix(vec3(dot(tint, vec3(0.2126, 0.7152, 0.0722))), tint, 1.0 + 1.3 * run * (1.0 - run));
  float amount = stroke * (0.4 + 0.75 * tone) * quiet * edge;

  vec3 lit = u_page + tint * amount * 0.95;
  lit += u_ink * core * 0.6;

  vec3 inked = mix(u_page, tint, clamp(amount * 0.9, 0.0, 1.0));
  inked = mix(inked, u_high, clamp(core, 0.0, 1.0));

  vec3 col = mix(inked, lit, dark);
  col += (hash(frag + 17.0) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}
`;function N({poles:h=3,streak:g=34,fineness:i=.6,speed:l=1,color:b="var(--primary)",poleColor:M="var(--ring)",pointerPole:z=!0,calm:R=.5,className:X,children:Y}){let p=f.useRef(null),_=S(),L=f.useRef({phase:k,last:0,x:.5,y:.5,toX:.5,toY:.5,follow:0,inside:!1});f.useEffect(()=>{if(_)return;let o=L.current,e=s=>{let a=p.current?.getBoundingClientRect();if(!a||!a.width||!a.height)return;let c=(s.clientX-a.left)/a.width,d=(s.clientY-a.top)/a.height;o.inside=c>=0&&d>=0&&c<=1&&d<=1,o.inside&&(o.toX=c,o.toY=1-d)},n=()=>{o.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",n),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",n),o.inside=!1}},[_]);let E=H(p,{fragment:B,maxDpr:1.5,stillAt:k,uniforms(o){let e=L.current,n=p.current,s=n?.width||1,a=n?.height||1,c=n&&n.clientWidth?s/n.clientWidth:1,d=performance.now(),w=e.last?Math.min((d-e.last)/1e3,.064):0;if(e.last=d,_)e.phase=k,e.follow=0;else{e.phase+=w*l,e.follow<.02&&e.inside&&(e.x=e.toX,e.y=e.toY);let C=1-Math.exp(-w*6);e.x+=(e.toX-e.x)*C,e.y+=(e.toY-e.y)*C,e.follow+=((e.inside&&z?1:0)-e.follow)*(1-Math.exp(-w*3))}let r=e.phase,F=e.follow*e.follow*(3-2*e.follow),T=.5+.3*Math.cos(r*.21)+.05*Math.sin(r*.53),P=.5+.27*Math.sin(r*.26+.4),A=.5+.31*Math.cos(r*.17+3.3),G=.5+.26*Math.sin(r*.23+3)+.05*Math.cos(r*.47),I=.5+.36*Math.sin(r*.13+1.2),W=.5+.3*Math.cos(r*.19+5.1),D=x(i);return{u_reach:x(g,6,90)*c/2,u_grain:(3.6-2.4*D)*c,u_third:h===3?1:0,u_calm:x(R),u_a:[(T+(e.x-T)*F)*s,(P+(e.y-P)*F)*a],u_b:[A*s,G*a],u_c:[I*s,W*a],u_page:o("var(--background)"),u_low:o(b),u_high:o(M),u_ink:o("var(--foreground)")}}},[h,g,i,l,b,M,z,R]),q={backgroundImage:`repeating-linear-gradient(118deg, color-mix(in oklab, ${b} 26%, transparent) 0 1px, transparent 1px 7px)`};return(0,m.jsxs)("div",{className:y("relative isolate overflow-hidden bg-background",X),children:[!E&&(0,m.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:q}),(0,m.jsx)("canvas",{ref:p,"aria-hidden":"true",className:y("absolute inset-0 -z-10 size-full",!E&&"hidden")}),Y]})}var t=u(v()),K=["Pricing","Security","Contact"];function O(h){let{thumb:g,...i}=h;return g?(0,t.jsx)(N,{...i,streak:(i.streak??34)*1.4,fineness:Math.max(0,(i.fineness??.6)-.3),calm:0,className:"size-full"}):(0,t.jsx)(N,{...i,calm:0,className:"grid items-end px-6 pt-24 pb-8",children:(0,t.jsxs)("div",{className:"mx-auto w-full max-w-5xl",children:[(0,t.jsxs)("div",{className:"flex flex-col gap-6 rounded-card border border-border bg-card p-6 sm:p-9 md:flex-row md:items-center md:justify-between",children:[(0,t.jsxs)("div",{className:"max-w-xl",children:[(0,t.jsx)("h2",{className:"text-title font-pack-display tracking-display text-balance",children:"Pull tomorrow's diary into shape"}),(0,t.jsx)("p",{className:"mt-3 max-w-[46ch] text-body text-muted-foreground",children:"Set Harbor up this afternoon and patients can book tonight. Move the pointer and a pole follows it."})]}),(0,t.jsx)("a",{href:"#start",className:"inline-flex h-11 shrink-0 items-center self-start rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:self-auto",children:"Set up your clinic"})]}),(0,t.jsxs)("div",{className:"mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-card border border-border bg-card px-6 py-4 text-sm text-muted-foreground",children:[(0,t.jsx)("span",{className:"font-medium text-foreground",children:"Harbor"}),(0,t.jsx)("ul",{className:"flex flex-wrap gap-x-6 gap-y-2",children:K.map(l=>(0,t.jsx)("li",{children:(0,t.jsx)("a",{href:`#${l.toLowerCase()}`,className:"rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:l})},l))})]})]})})}export{O as default};
