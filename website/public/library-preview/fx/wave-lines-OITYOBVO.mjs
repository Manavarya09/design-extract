import{a as C,i as X,j as d}from"./chunk-TQCXE7DO.mjs";import{a as y}from"./chunk-DI3CYIUS.mjs";import{a as S}from"./chunk-D7JSMWTU.mjs";import{b as u,c as p}from"./chunk-EP2SWQJT.mjs";var f=u(S());var c=u(p()),k=9,I=`
uniform vec2 u_size;
uniform float u_dpr;
uniform float u_phase;
uniform float u_count;
uniform float u_amp;
uniform float u_turn;
uniform float u_thick;
uniform float u_bend;
uniform float u_intensity;
uniform float u_fade;
uniform float u_dark;
uniform vec4 u_dent;
uniform vec3 u_page;
uniform vec3 u_line;
uniform vec3 u_crest;

// The sheet is treated as a continuous surface: every pixel is asked which
// line number (a fraction) passes through it, and lines are drawn where that
// number is whole. Finding it takes two rounds, because how far a line has
// moved depends on which line it is.

// How high the wave of line number i is at this x, from -1 to 1.
float wave(float i, float x) {
  float shift = i * 0.42;
  return sin(x * u_turn - u_phase * 1.1 + shift) * 0.72 + sin(x * u_turn * 2.3 + u_phase * 0.6 + shift * 1.7) * 0.28;
}

// The line number resting at height y.
float resting(float y, float height) {
  float rel = max((y / height - 0.03) / 0.94, -0.05);
  float c = u_bend;
  return (u_count - 1.0) * (sqrt(max((1.0 - c) * (1.0 - c) + 4.0 * c * rel, 0.0)) - (1.0 - c)) / (2.0 * c);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y) / u_dpr;
  float height = u_size.y / u_dpr;
  float last = u_count - 1.0;
  // The pointer's dent pushes the sheet away from itself, up and down.
  vec2 d = p - u_dent.xy;
  float y = p.y - (d.y / u_dent.z) * exp(-2.0 * dot(d, d) / (u_dent.z * u_dent.z)) * u_dent.w;

  float first = resting(y, height);
  float far = clamp(first / last, 0.0, 1.0);
  // Far lines (toward the top) sit closer together and move less, in step with
  // their spacing; the swell rises and settles across the sheet.
  float swell = 0.3 + 0.7 * (0.5 + 0.5 * sin(p.x * 0.0027 + u_phase * 0.23 + first * 0.29));
  float reach = u_amp * swell * min(1.0, (1.0 - u_bend) + 2.0 * u_bend * far);
  float second = resting(y - reach * wave(first, p.x), height);
  float lifted = wave(second, p.x);
  float v = resting(y - reach * lifted, height);

  float n = floor(v + 0.5);
  float along = clamp(v / last, 0.0, 1.0);
  float spread = (1.0 - u_bend) + 2.0 * u_bend * along;
  float depth = min(1.0, spread);
  float dist = abs(v - n) * height * 0.94 * spread / last;
  float inside = step(-0.5, v) * step(v, last + 0.5);
  float edge = mix(1.0, smoothstep(0.0, 0.26, min(along, 1.0 - along)), u_fade);
  float strength = inside * edge * (0.4 + 0.6 * depth);
  float half_width = u_thick * (0.3 + 0.35 * depth);
  float soft = 0.7 / u_dpr;
  float line = 1.0 - smoothstep(half_width - soft, half_width + soft, dist);
  // Nearer lines carry a wider halo, which is most of the sense of depth.
  float fall = dist / (1.0 + 4.5 * depth);
  float halo = 0.36 / (1.0 + fall * fall) * smoothstep(0.5, 0.25, abs(v - n)) * mix(0.45, 1.0, u_dark);
  // Crests are up the page, so a negative wave is a high point.
  float lift = smoothstep(0.1, 0.95, -lifted * swell * 1.5);
  vec3 ink = mix(u_line, u_crest, lift);
  float a = (line + halo * (0.6 + 0.8 * lift)) * strength * u_intensity;
  vec3 lit = u_page + ink * a;
  vec3 inked = mix(u_page, ink, clamp(a, 0.0, 1.0));
  gl_FragColor = vec4(mix(inked, lit, u_dark), 1.0);
}
`;function M({count:g=18,amplitude:h=16,wavelength:r=360,speed:N=1,thickness:R=1.4,perspective:L=.4,reach:z=150,press:E=26,intensity:_=.85,fade:W=!0,color:v="var(--primary)",crestColor:F="var(--ring)",className:Y,children:$}){let m=f.useRef(null),x=C(),P=f.useRef({phase:k,last:0,x:0,y:0,strength:0,toX:0,toY:0,inside:!1});f.useEffect(()=>{if(x)return;let t=P.current,e=s=>{let a=m.current?.getBoundingClientRect();if(!a)return;let i=s.clientX-a.left,o=s.clientY-a.top;t.inside=i>=0&&o>=0&&i<=a.width&&o<=a.height,t.inside&&(t.toX=i,t.toY=o)},l=()=>{t.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",l),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",l),t.inside=!1}},[x]);let b=d(Math.round(g),2,60),A=X(m,{fragment:I,stillAt:k,uniforms(t){let e=P.current,l=performance.now(),s=e.last?Math.min((l-e.last)/1e3,.064):0;if(e.last=l,x)e.phase=k,e.strength=0;else{e.phase+=s*N,e.inside&&e.strength<.02&&(e.x=e.toX,e.y=e.toY);let T=1-Math.exp(-s*8);e.x+=(e.toX-e.x)*T,e.y+=(e.toY-e.y)*T,e.strength+=((e.inside?1:0)-e.strength)*(1-Math.exp(-s*4))}let a=m.current,i=t("var(--background)"),o=Math.max(40,z);return{u_dpr:a&&a.clientWidth?a.width/a.clientWidth:1,u_phase:e.phase,u_count:b,u_amp:Math.max(0,h),u_turn:Math.PI*2/Math.max(40,r),u_thick:Math.max(.3,R),u_bend:Math.max(.001,d(L)*.9),u_intensity:d(_),u_fade:W?1:0,u_dark:i[0]*.3+i[1]*.59+i[2]*.11<.4?1:0,u_dent:[e.x,e.y,o,Math.min(Math.max(0,E),o*.6)*3.3*e.strength],u_page:i,u_line:t(v),u_crest:t(F)}}},[b,h,r,N,R,L,z,E,_,W,v,F]),w=(100/b).toFixed(3),H=`repeating-linear-gradient(to bottom, transparent 0 calc(${w}% - 1px), color-mix(in oklab, ${v} ${Math.round(d(_)*50)}%, transparent) calc(${w}% - 1px) ${w}%)`;return(0,c.jsxs)("div",{className:y("relative isolate overflow-hidden bg-background",Y),children:[(0,c.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:{backgroundImage:H}}),(0,c.jsx)("canvas",{ref:m,"aria-hidden":"true",className:y("absolute inset-0 -z-10 size-full",!A&&"hidden")}),$]})}var n=u(p());function q(g){let{thumb:h,...r}=g;return h?(0,n.jsx)(M,{...r,className:"size-full"}):(0,n.jsx)(M,{...r,className:"grid place-items-center px-6 py-20 text-center",children:(0,n.jsxs)("div",{className:"max-w-2xl",children:[(0,n.jsx)("p",{className:"text-sm font-medium text-muted-foreground",children:"Harbor for clinics"}),(0,n.jsx)("h2",{className:"mt-3 text-display font-pack-display tracking-display text-balance",children:"Fill the diary without the phone calls"}),(0,n.jsx)("p",{className:"mx-auto mt-4 max-w-[44ch] text-body text-muted-foreground",children:"Patients book online, reminders go out on time, and cancelled slots are offered to the waiting list. Move the pointer across the lines."}),(0,n.jsx)("a",{href:"#start",className:"mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"Start a trial"})]})})}export{q as default};
