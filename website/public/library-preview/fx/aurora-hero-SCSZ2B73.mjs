import{a as F,i as H,j as u}from"./chunk-UPA5SK2L.mjs";import{a as b}from"./chunk-3NIA5UDJ.mjs";import{a as O}from"./chunk-3QU6OLRX.mjs";import{b as l,c as m}from"./chunk-ZMZEF7OO.mjs";var n=l(O());var t=l(m()),y=23,X=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_intensity;
uniform float u_pull;
uniform float u_near;
uniform float u_grain;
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
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float s = 0.5 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.02 + 7.3;
  s += 0.3 * noise(p);
  p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.02 + 7.3;
  return s + 0.2 * noise(p);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  float aspect = u_size.x / u_size.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = u_phase;

  // The pointer draws the light toward itself.
  vec2 m = vec2(u_at.x * aspect, u_at.y);
  vec2 d = m - p;
  float near = exp(-dot(d, d) * 2.6) * u_near;
  p += d * near * u_pull * 0.45;

  vec3 sum = vec3(0.0);
  float amount = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float x = p.x * (0.85 + fi * 0.3) + fi * 3.7;
    // Where the lower hem of this curtain hangs, swaying slowly.
    float sway = fbm(vec2(x * 1.1 + t * 0.045 * (1.0 + fi * 0.35), t * 0.03 + fi * 2.3));
    float hem = 0.5 + (sway - 0.5) * 0.5 + fi * 0.07;
    float above = p.y - hem;
    // A bright hem that fades upward, longest for the back curtain.
    float band = smoothstep(-0.035, 0.025, above) * exp(-max(above, 0.0) * (3.4 - fi * 0.7));
    // Folds running up the curtain.
    float folds = 0.45 + 0.55 * noise(vec2(x * 11.0 + t * 0.22, fi * 4.0 + t * 0.05));
    band *= folds * (0.65 + 0.35 * sin(x * 1.7 + t * 0.17 + fi * 1.3));
    vec3 tone = i == 0 ? u_first : (i == 1 ? mix(u_first, u_second, 0.55) : u_second);
    float weight = 1.0 - fi * 0.22;
    sum += tone * band * weight;
    amount += band * weight;
  }
  // A soft bloom where the pointer is.
  vec3 middle = mix(u_first, u_second, 0.4);
  sum += middle * near * 0.35 * u_pull;
  amount += near * 0.35 * u_pull;

  vec3 tone = sum / max(amount, 0.001);
  float a = clamp(amount * u_intensity * 0.9, 0.0, 1.2);
  // Keep the top edge and the lower half quiet.
  a *= smoothstep(1.08, 0.8, uv.y) * smoothstep(0.18, 0.42, uv.y);

  float lum = dot(u_page, vec3(0.299, 0.587, 0.114));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);
  vec3 onDark = 1.0 - (1.0 - u_page) * (1.0 - clamp(tone * a, 0.0, 1.0));
  vec3 onLight = mix(u_page, tone, clamp(a * 0.42, 0.0, 0.55));
  vec3 col = mix(onLight, onDark, dark);

  col += (hash(gl_FragCoord.xy + floor(u_time * 24.0) * 5.17) - 0.5) * u_grain * 0.11;
  gl_FragColor = vec4(col, 1.0);
}
`,Y=["SOC 2 Type II","99.99% ingest uptime","4 min median time to cause"];function L({headline:c="Every incident, already explained.",lede:d="Tideline joins your logs, traces and deploys into one timeline, so whoever is on call opens the page and sees what changed, where, and who shipped it.",eyebrow:_="Deploy diffs inside every alert",cta:C="Get started",proof:M=Y,intensity:p=1,speed:w=1,pull:k=.5,color:i="var(--primary)",grain:N=.35,onSubmit:S,className:$}){let f=n.useRef(null),h=F(),R=n.useId(),[E,D]=n.useState(""),A=n.useRef({phase:y,last:0,x:.5,y:.7,toX:.5,toY:.7,near:0,inside:!1});n.useEffect(()=>{if(h)return;let a=A.current,e=r=>{let o=f.current?.getBoundingClientRect();if(!o||!o.width||!o.height)return;let x=(r.clientX-o.left)/o.width,v=(r.clientY-o.top)/o.height;a.inside=x>=0&&v>=0&&x<=1&&v<=1,a.inside&&(a.toX=x,a.toY=1-v)},s=()=>{a.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",s),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",s),a.inside=!1}},[h]);let I=H(f,{fragment:X,maxDpr:.8,stillAt:y,uniforms(a){let e=A.current,s=performance.now(),r=e.last?Math.min((s-e.last)/1e3,.064):0;if(e.last=s,h)e.phase=y,e.near=0;else{e.phase+=r*w;let o=1-Math.exp(-r*3);e.x+=(e.toX-e.x)*o,e.y+=(e.toY-e.y)*o,e.near+=((e.inside?1:0)-e.near)*(1-Math.exp(-r*2))}return{u_phase:e.phase,u_intensity:u(p,0,1.5),u_pull:u(k),u_near:e.near,u_grain:u(N),u_at:[e.x,e.y],u_page:a("var(--background)"),u_first:a(i),u_second:a("var(--ring)")}}},[w,p,k,i,N]),g=`${Math.round(u(p,0,1.5)*34)}%`,P=[`radial-gradient(60% 38% at 28% 18%, color-mix(in oklab, ${i} ${g}, transparent), transparent 72%)`,`radial-gradient(52% 34% at 72% 24%, color-mix(in oklab, var(--ring) ${g}, transparent), transparent 70%)`,`radial-gradient(80% 30% at 50% 6%, color-mix(in oklab, ${i} ${g}, transparent), transparent 75%)`].join(", "),G=a=>{a.preventDefault();let e=String(new FormData(a.currentTarget).get("email")||"").trim();e&&(S?.(e),D(e))},T=M.slice(0,3);return(0,t.jsxs)("section",{className:b("relative isolate overflow-hidden bg-background text-foreground",$),children:[(0,t.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:{backgroundImage:P}}),(0,t.jsx)("canvas",{ref:f,"aria-hidden":"true",className:b("absolute inset-0 -z-10 size-full",!I&&"hidden")}),(0,t.jsx)("div",{"aria-hidden":"true",className:"absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-b from-transparent to-background"}),(0,t.jsxs)("div",{className:"mx-auto flex min-h-[38rem] max-w-5xl flex-col items-center justify-center px-5 pt-24 pb-20 text-center sm:px-8 sm:pt-32 sm:pb-24",children:[_?(0,t.jsxs)("p",{className:"inline-flex items-center gap-2 rounded-full border border-border bg-background/70 py-1 pr-3 pl-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm sm:text-sm",children:[(0,t.jsx)("span",{className:"rounded-full bg-primary px-2 py-0.5 text-[0.7rem] font-semibold text-primary-foreground sm:text-xs",children:"New"}),_]}):null,(0,t.jsx)("h1",{className:"mt-7 max-w-[13ch] font-pack-display text-[clamp(2.75rem,8.6vw,6.75rem)] leading-[0.94] tracking-[-0.048em] text-balance",children:c}),(0,t.jsx)("p",{className:"mt-6 max-w-[54ch] text-base text-muted-foreground text-pretty sm:text-lg",children:d}),(0,t.jsxs)("form",{onSubmit:G,className:"mt-9 w-full max-w-md",children:[(0,t.jsxs)("div",{className:"flex flex-col gap-2 rounded-button border border-border bg-card/80 p-1.5 backdrop-blur-sm sm:flex-row sm:items-center",children:[(0,t.jsx)("label",{htmlFor:`${R}-email`,className:"sr-only",children:"Work email"}),(0,t.jsx)("input",{id:`${R}-email`,name:"email",type:"email",required:!0,autoComplete:"email",placeholder:"you@company.com",className:"h-11 min-w-0 flex-1 rounded-button border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"}),(0,t.jsx)("button",{type:"submit",className:"inline-flex h-11 shrink-0 items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:C})]}),(0,t.jsx)("p",{role:"status","aria-live":"polite",className:"mt-3 min-h-5 text-sm text-muted-foreground",children:E?`Thanks. A sign-in link is on its way to ${E}.`:""})]}),T.length?(0,t.jsx)("ul",{className:"mt-4 flex flex-wrap items-center justify-center gap-2","aria-label":"Why teams trust Tideline",children:T.map(a=>(0,t.jsxs)("li",{className:"inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur-sm",children:[(0,t.jsx)("span",{"aria-hidden":"true",className:"size-1.5 rounded-full",style:{backgroundColor:i}}),a]},a))}):null]})]})}var z=l(m());function j({thumb:c,...d}){return(0,z.jsx)(L,{...d,className:c?"min-h-full":void 0})}export{j as default};
