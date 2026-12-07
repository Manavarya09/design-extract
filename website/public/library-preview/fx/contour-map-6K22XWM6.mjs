import{a as E,i as T,j as x}from"./chunk-TQCXE7DO.mjs";import{a as b}from"./chunk-DI3CYIUS.mjs";import{a as S}from"./chunk-D7JSMWTU.mjs";import{b as u,c as v}from"./chunk-EP2SWQJT.mjs";var d=u(S());var p=u(v()),w=12,X=`
uniform vec2 u_size;
uniform float u_time;
uniform float u_dpr;
uniform float u_phase;
uniform float u_levels;
uniform float u_scale;
uniform float u_thick;
uniform float u_intensity;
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

  // High ground is tinted in steps, band by band, as on a printed map.
  float band = clamp(floor(f) / count, 0.0, 1.2);
  vec3 col = lay(u_page, u_line, band * band * 0.2 * u_intensity);
  col = lay(col, u_index, smoothstep(0.62, 1.0, band) * 0.07 * u_intensity);

  vec3 ink = mix(u_line, u_index, index);
  float a = line * (0.6 + 0.4 * index) * u_intensity;
  col = lay(col, ink, a);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.008;
  gl_FragColor = vec4(col, 1.0);
}
`;function M({levels:m=12,scale:f=260,speed:l=1,thickness:o=1.1,intensity:y=.8,hill:N=!0,color:g="var(--primary)",indexColor:k="var(--ring)",className:z,children:F}){let h=d.useRef(null),_=E(),C=d.useRef({phase:w,last:0,x:0,y:0,rise:0,toX:0,toY:0,inside:!1});d.useEffect(()=>{if(_)return;let a=C.current,e=s=>{let n=h.current?.getBoundingClientRect();if(!n)return;let i=s.clientX-n.left,r=s.clientY-n.top;a.inside=i>=0&&r>=0&&i<=n.width&&r<=n.height,a.inside&&(a.toX=i,a.toY=r)},c=()=>{a.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",c),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",c),a.inside=!1}},[_]);let L=T(h,{fragment:X,stillAt:w,uniforms(a){let e=C.current,c=performance.now(),s=e.last?Math.min((c-e.last)/1e3,.064):0;if(e.last=c,_)e.phase=w,e.rise=0;else{e.phase+=s*l;let r=N&&e.inside;r&&e.rise<.02&&(e.x=e.toX,e.y=e.toY);let R=1-Math.exp(-s*7);e.x+=(e.toX-e.x)*R,e.y+=(e.toY-e.y)*R,e.rise+=((r?1:0)-e.rise)*(1-Math.exp(-s*3.5))}let n=h.current,i=a("var(--background)");return{u_dpr:n&&n.clientWidth?n.width/n.clientWidth:1,u_phase:e.phase,u_levels:x(Math.round(m),2,40),u_scale:Math.max(60,f),u_thick:Math.max(.2,o),u_intensity:x(y),u_dark:i[0]*.3+i[1]*.59+i[2]*.11<.4?1:0,u_hill:[e.x,e.y,e.rise],u_page:i,u_line:a(g),u_index:a(k)}}},[m,f,l,o,y,N,g,k]),q=`color-mix(in oklab, ${g} ${Math.round(x(y)*45)}%, transparent)`,P=[`repeating-radial-gradient(ellipse 60% 70% at 24% 30%, transparent 0 27px, ${q} 27px 28px)`,`repeating-radial-gradient(ellipse 70% 60% at 82% 78%, transparent 0 33px, ${q} 33px 34px)`].join(", ");return(0,p.jsxs)("div",{className:b("relative isolate overflow-hidden bg-background",z),children:[(0,p.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:{backgroundImage:P}}),(0,p.jsx)("canvas",{ref:h,"aria-hidden":"true",className:b("absolute inset-0 -z-10 size-full",!L&&"hidden")}),F]})}var t=u(v()),Y=[{name:"Quayside Physiotherapy",place:"Harbour Road",away:"0.4 miles",next:"Today, 4:20 pm"},{name:"Northgate Dental",place:"Mill Lane",away:"1.1 miles",next:"Tomorrow, 9:00 am"},{name:"Fenwick Eye Clinic",place:"Station Square",away:"2.3 miles",next:"Thursday, 2:40 pm"}];function A(m){let{thumb:f,...l}=m;return f?(0,t.jsx)(M,{...l,className:"size-full"}):(0,t.jsx)(M,{...l,className:"grid place-items-center px-6 py-16",children:(0,t.jsxs)("div",{className:"grid w-full max-w-5xl items-center gap-10 md:grid-cols-[1fr_22rem]",children:[(0,t.jsxs)("div",{children:[(0,t.jsx)("h2",{className:"text-display font-pack-display tracking-display text-balance",children:"Find a clinic near you"}),(0,t.jsx)("p",{className:"mt-4 max-w-[42ch] text-body text-muted-foreground",children:"Harbor lists the nearest clinics with their next free appointment. Move the pointer to raise a hill on the map."}),(0,t.jsx)("a",{href:"#clinics",className:"mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"Use my location"})]}),(0,t.jsx)("ul",{className:"divide-y divide-border rounded-card border border-border bg-card text-sm",children:Y.map(o=>(0,t.jsxs)("li",{className:"flex items-start justify-between gap-4 px-4 py-3.5",children:[(0,t.jsxs)("div",{className:"min-w-0",children:[(0,t.jsx)("p",{className:"font-medium",children:o.name}),(0,t.jsxs)("p",{className:"mt-0.5 text-muted-foreground",children:[o.place,", ",o.away]})]}),(0,t.jsx)("p",{className:"shrink-0 text-right text-muted-foreground",children:o.next})]},o.name))})]})})}export{A as default};
