import{a as T,i as z,j as d}from"./chunk-UPA5SK2L.mjs";import{a as b}from"./chunk-3NIA5UDJ.mjs";import{a as X}from"./chunk-3QU6OLRX.mjs";import{b as u,c as x}from"./chunk-ZMZEF7OO.mjs";var p=u(X());var f=u(x()),w=12,Y=`
uniform vec2 u_size;
uniform float u_time;
uniform float u_dpr;
uniform float u_phase;
uniform float u_levels;
uniform float u_scale;
uniform float u_thick;
uniform float u_intensity;
uniform float u_glow;
uniform float u_dark;
uniform vec3 u_hill;
uniform vec3 u_page;
uniform vec3 u_line;
uniform vec3 u_index;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// The height of the land at a point, in CSS pixels from the top left.
float land(vec2 p) {
  vec2 q = p / u_scale;
  float t = u_phase;
  // A slow bend first, so the hills change shape instead of only sliding.
  q += 0.3 * vec2(sin(q.y * 1.3 + t * 0.11), cos(q.x * 1.1 - t * 0.09));
  vec2 a = vec2(q.x * 0.866 + q.y * 0.5, q.y * 0.866 - q.x * 0.5);
  vec2 b = vec2(q.x * 0.342 - q.y * 0.94, q.y * 0.342 + q.x * 0.94) * 1.9;
  float h = noise(a + vec2(t * 0.035, -t * 0.022)) * 0.62
          + noise(b + vec2(31.4 - t * 0.03, 7.7 + t * 0.041)) * 0.28
          + noise(q * 3.7 + vec2(11.1, 3.3 - t * 0.05)) * 0.1;
  vec2 d = p - u_hill.xy;
  h += u_hill.z * 0.4 * exp(-dot(d, d) / 16900.0);
  return h;
}

vec3 lay(vec3 base, vec3 c, float a) {
  return mix(mix(base, c, clamp(a, 0.0, 1.0)), base + c * a, u_dark);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y) / u_dpr;
  float h = land(p);
  vec2 slope = vec2(land(p + vec2(1.0, 0.0)) - h, land(p + vec2(0.0, 1.0)) - h);
  float count = u_levels * 1.3;
  float f = h * count;
  float n = floor(f + 0.5);
  float off = abs(f - n);
  // Distance to the nearest line, in pixels, from the slope of the land.
  float dist = off / (length(slope) * count + 0.00002);
  float index = 1.0 - step(0.5, mod(n + 2.0, 5.0));
  float half_width = u_thick * (0.5 + 0.55 * index);
  float soft = 0.75 / u_dpr;
  float line = 1.0 - smoothstep(half_width - soft, half_width + soft, dist);
  float halo = exp(-dist / (2.5 + 5.0 * index)) * smoothstep(0.5, 0.3, off) * u_glow;

  // High ground is tinted in steps, band by band, as on a printed map.
  float band = clamp(floor(f) / count, 0.0, 1.2);
  vec3 col = lay(u_page, u_line, band * band * 0.2 * u_intensity);
  col = lay(col, u_index, smoothstep(0.62, 1.0, band) * 0.07 * u_intensity);

  vec3 ink = mix(u_line, u_index, index);
  float a = (line * (0.6 + 0.4 * index) + halo * (0.22 + 0.3 * index)) * u_intensity;
  col = lay(col, ink, a);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.008;
  gl_FragColor = vec4(col, 1.0);
}
`;function M({levels:m=12,scale:h=260,speed:l=1,thickness:n=1.1,intensity:y=.8,glow:N=.7,hill:k=!0,color:g="var(--primary)",indexColor:C="var(--ring)",className:F,children:L}){let v=p.useRef(null),_=T(),q=p.useRef({phase:w,last:0,x:0,y:0,rise:0,toX:0,toY:0,inside:!1});p.useEffect(()=>{if(_)return;let a=q.current,e=s=>{let o=v.current?.getBoundingClientRect();if(!o)return;let i=s.clientX-o.left,r=s.clientY-o.top;a.inside=i>=0&&r>=0&&i<=o.width&&r<=o.height,a.inside&&(a.toX=i,a.toY=r)},c=()=>{a.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",c),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",c),a.inside=!1}},[_]);let P=z(v,{fragment:Y,stillAt:w,uniforms(a){let e=q.current,c=performance.now(),s=e.last?Math.min((c-e.last)/1e3,.064):0;if(e.last=c,_)e.phase=w,e.rise=0;else{e.phase+=s*l;let r=k&&e.inside;r&&e.rise<.02&&(e.x=e.toX,e.y=e.toY);let E=1-Math.exp(-s*7);e.x+=(e.toX-e.x)*E,e.y+=(e.toY-e.y)*E,e.rise+=((r?1:0)-e.rise)*(1-Math.exp(-s*3.5))}let o=v.current,i=a("var(--background)");return{u_dpr:o&&o.clientWidth?o.width/o.clientWidth:1,u_phase:e.phase,u_levels:d(Math.round(m),2,40),u_scale:Math.max(60,h),u_thick:Math.max(.2,n),u_intensity:d(y),u_glow:d(N),u_dark:i[0]*.3+i[1]*.59+i[2]*.11<.4?1:0,u_hill:[e.x,e.y,e.rise],u_page:i,u_line:a(g),u_index:a(C)}}},[m,h,l,n,y,N,k,g,C]),R=`color-mix(in oklab, ${g} ${Math.round(d(y)*45)}%, transparent)`,S=[`repeating-radial-gradient(ellipse 60% 70% at 24% 30%, transparent 0 27px, ${R} 27px 28px)`,`repeating-radial-gradient(ellipse 70% 60% at 82% 78%, transparent 0 33px, ${R} 33px 34px)`].join(", ");return(0,f.jsxs)("div",{className:b("relative isolate overflow-hidden bg-background",F),children:[(0,f.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:{backgroundImage:S}}),(0,f.jsx)("canvas",{ref:v,"aria-hidden":"true",className:b("absolute inset-0 -z-10 size-full",!P&&"hidden")}),L]})}var t=u(x()),A=[{name:"Quayside Physiotherapy",place:"Harbour Road",away:"0.4 miles",next:"Today, 4:20 pm"},{name:"Northgate Dental",place:"Mill Lane",away:"1.1 miles",next:"Tomorrow, 9:00 am"},{name:"Fenwick Eye Clinic",place:"Station Square",away:"2.3 miles",next:"Thursday, 2:40 pm"}];function H(m){let{thumb:h,...l}=m;return h?(0,t.jsx)(M,{...l,className:"size-full"}):(0,t.jsx)(M,{...l,className:"grid place-items-center px-6 py-16",children:(0,t.jsxs)("div",{className:"grid w-full max-w-5xl items-center gap-10 md:grid-cols-[1fr_22rem]",children:[(0,t.jsxs)("div",{children:[(0,t.jsx)("h2",{className:"text-display font-pack-display tracking-display text-balance",children:"Find a clinic near you"}),(0,t.jsx)("p",{className:"mt-4 max-w-[42ch] text-body text-muted-foreground",children:"Harbor lists the nearest clinics with their next free appointment. Move the pointer to raise a hill on the map."}),(0,t.jsx)("a",{href:"#clinics",className:"mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"Use my location"})]}),(0,t.jsx)("ul",{className:"divide-y divide-border rounded-card border border-border bg-card text-sm",children:A.map(n=>(0,t.jsxs)("li",{className:"flex items-start justify-between gap-4 px-4 py-3.5",children:[(0,t.jsxs)("div",{className:"min-w-0",children:[(0,t.jsx)("p",{className:"font-medium",children:n.name}),(0,t.jsxs)("p",{className:"mt-0.5 text-muted-foreground",children:[n.place,", ",n.away]})]}),(0,t.jsx)("p",{className:"shrink-0 text-right text-muted-foreground",children:n.next})]},n.name))})]})})}export{H as default};
