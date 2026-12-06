import{a as G,i as H,j as l}from"./chunk-UPA5SK2L.mjs";import{a as L}from"./chunk-3NIA5UDJ.mjs";import{a as B}from"./chunk-3QU6OLRX.mjs";import{b as h,c as k}from"./chunk-ZMZEF7OO.mjs";var g=h(B());var b=h(k()),E=10,U=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_thick;
uniform float u_sets;
uniform vec3 u_gaps;
uniform vec2 u_a;
uniform vec2 u_b;
uniform vec2 u_c;
uniform vec3 u_page;
uniform vec3 u_ink;
uniform vec3 u_first;
uniform vec3 u_second;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// How much of this pixel a ring line covers. x is the distance from the
// centre in pixels; the edge is softened over one pixel, so lines stay crisp
// without shimmering.
float rings(float x, float gap) {
  float off = abs(fract(x / gap) - 0.5) * gap;
  float edge = u_thick * 0.5;
  return (1.0 - smoothstep(edge - 0.5, edge + 0.5, off)) * min(1.0, u_thick + 0.25);
}

// A soft halo either side of each line.
float halo(float x, float gap) {
  float off = abs(fract(x / gap) - 0.5) * gap;
  return exp(-off * off / (u_thick * u_thick * 2.5 + 1.0));
}

void main() {
  vec2 at = gl_FragCoord.xy;
  float reach = max(u_size.x, u_size.y);
  float da = length(at - u_a);
  float db = length(at - u_b);
  float dc = length(at - u_c);
  float third = step(2.5, u_sets);

  // Each set is strongest near its own centre.
  float fa = 0.2 + 0.8 * exp(-da / (reach * 0.3));
  float fb = 0.2 + 0.8 * exp(-db / (reach * 0.3));
  float fc = (0.35 + 0.65 * exp(-dc / (reach * 0.36))) * third;
  float a = rings(da, u_gaps.x) * fa;
  float b = rings(db, u_gaps.y) * fb;
  float c = rings(dc, u_gaps.z) * fc;

  // The slow bands the eye sees between two sets, as a faint wash of light.
  float beat = 0.5 + 0.5 * cos(6.2832 * (da / u_gaps.x - db / u_gaps.y));
  beat = beat * beat * beat;
  // Lines are a little brighter where the two sets fall into step.
  a *= 0.7 + 0.4 * beat;
  b *= 0.7 + 0.4 * beat;
  beat *= fa * fb;
  float cross = a * b + (a + b) * c;

  vec3 mid = mix(u_first, u_second, 0.5);
  float lum = dot(u_page, vec3(0.299, 0.587, 0.114));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  // Light on a dark page.
  float ga = halo(da, u_gaps.x) * fa;
  float gb = halo(db, u_gaps.y) * fb;
  vec3 wash = mix(u_first, u_second, clamp(0.5 + (fb - fa) * 1.6, 0.0, 1.0));
  vec3 onDark = u_page + wash * beat * 0.26;
  onDark += u_first * ga * 0.34 + u_second * gb * 0.16;
  onDark += u_first * 1.15 * a + u_second * b * 0.8 + mix(mid, u_ink, 0.6) * c * 0.55;
  onDark += (u_ink * 0.5 + mid * 0.5) * cross * 0.15;

  // Ink on a light page.
  vec3 onLight = u_page * mix(vec3(1.0), wash, beat * 0.35);
  onLight = mix(onLight, u_first * 0.72, a * 0.9);
  onLight = mix(onLight, u_second * u_second * 0.6, b * 0.9);
  onLight = mix(onLight, u_ink, c * 0.5);
  onLight = mix(onLight, u_ink, cross * 0.5);
  vec3 col = mix(onLight, onDark, dark);

  col += (hash(at + floor(u_time * 24.0) * 5.17) - 0.5) * 0.01;
  gl_FragColor = vec4(col, 1.0);
}
`;function $({spacing:m=12,thickness:d=1.6,sets:p=2,speed:z=1,drift:w=.3,color:y="var(--primary)",secondColor:M="var(--ring)",follow:_=!0,className:I,children:X}){let x=g.useRef(null),R=G(),D=g.useRef({phase:E,last:0,x:.5,y:.5,pull:0,toX:.5,toY:.5,inside:!1});g.useEffect(()=>{if(R||!_)return;let t=D.current,e=c=>{let o=x.current?.getBoundingClientRect();if(!o||!o.width||!o.height)return;let n=(c.clientX-o.left)/o.width,i=(c.clientY-o.top)/o.height;t.inside=n>=0&&i>=0&&n<=1&&i<=1,t.inside&&(t.toX=n,t.toY=1-i)},r=()=>{t.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",r),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",r),t.inside=!1}},[R,_]);let Y=H(x,{fragment:U,maxDpr:1.5,stillAt:E,uniforms(t){let e=D.current,r=performance.now(),c=e.last?Math.min((r-e.last)/1e3,.064):0;e.last=r;let o=x.current,n=o?.width||1,i=o?.height||1,C=o&&o.clientWidth?n/o.clientWidth:1;if(R)e.phase=E,e.pull=0;else{e.phase+=c*z,e.pull<.02&&e.inside&&(e.x=e.toX,e.y=e.toY);let F=1-Math.exp(-c*5);e.x+=(e.toX-e.x)*F,e.y+=(e.toY-e.y)*F,e.pull+=((e.inside&&_?1:0)-e.pull)*(1-Math.exp(-c*3))}let s=e.phase,u=l(w)*Math.min(n,i),N=l(m,3,80)*C,W=[n/2+u*Math.cos(s*.17+.4),i/2+u*.8*Math.sin(s*.23+1.1)],f=[n/2-u*Math.cos(s*.15+.9),i/2-u*.8*Math.sin(s*.2+.6)],O=[n/2+u*.9*Math.sin(s*.11+5.2),i/2+u*.7*Math.cos(s*.15+.7)];return f=[f[0]+(e.x*n-f[0])*e.pull,f[1]+(e.y*i-f[1])*e.pull],{u_thick:l(d,.4,8)*C,u_sets:p>=3?3:2,u_gaps:[N*(1+.05*Math.sin(s*.31)),N*(1.07+.05*Math.sin(s*.27+2.1)),N*(.93+.05*Math.sin(s*.23+4.2))],u_a:W,u_b:f,u_c:O,u_page:t("var(--background)"),u_ink:t("var(--foreground)"),u_first:t(y),u_second:t(M)}}},[m,d,p,z,w,y,M,_]),P=l(m,3,80),T=l(d,.4,8),v=Math.round(l(w)*40),A=(t,e,r)=>`repeating-radial-gradient(circle at ${t}, color-mix(in oklab, ${e} 70%, transparent) 0 ${T}px, transparent ${T+.5}px ${r}px)`,S=[A(`${50+v}% ${50-v*.6}%`,y,P),A(`${50-v}% ${50+v*.6}%`,M,P*1.07)].join(", ");return(0,b.jsxs)("div",{className:L("relative isolate overflow-hidden bg-background",I),children:[(0,b.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:{backgroundImage:S}}),(0,b.jsx)("canvas",{ref:x,"aria-hidden":"true",className:L("absolute inset-0 -z-10 size-full",!Y&&"hidden")}),X]})}var a=h(k());function j(m){let{thumb:d,...p}=m;return d?(0,a.jsx)($,{...p,className:"size-full"}):(0,a.jsx)($,{...p,className:"grid place-items-center px-6 py-20",children:(0,a.jsxs)("section",{className:"w-full max-w-2xl rounded-card border border-border bg-card p-7 shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_18%,transparent),0_30px_90px_-30px_color-mix(in_oklab,var(--primary)_70%,transparent)] sm:p-10",children:[(0,a.jsx)("h2",{className:"text-title font-pack-heading text-balance text-foreground",children:"Get the Harbor notes each month"}),(0,a.jsx)("p",{className:"mt-3 max-w-[48ch] text-body text-muted-foreground",children:"One short email on running a clinic diary: fewer no-shows, shorter waiting lists. Move the pointer and one set of rings follows it."}),(0,a.jsxs)("form",{className:"mt-6 flex flex-col gap-3 sm:flex-row",action:"#subscribe",children:[(0,a.jsx)("label",{className:"sr-only",htmlFor:"moire-rings-email",children:"Work email"}),(0,a.jsx)("input",{id:"moire-rings-email",type:"email",name:"email",autoComplete:"email",placeholder:"you@clinic.example",className:"h-11 min-w-0 flex-1 rounded-button border border-input bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"}),(0,a.jsx)("button",{type:"submit",className:"inline-flex h-11 shrink-0 items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"Subscribe"})]}),(0,a.jsx)("p",{className:"mt-3 text-sm text-muted-foreground",children:"No more than one a month. Unsubscribe in one click."})]})})}export{j as default};
