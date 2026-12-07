import{a as T,i as z,j as r}from"./chunk-TQCXE7DO.mjs";import{a as w}from"./chunk-DI3CYIUS.mjs";import{a as X}from"./chunk-D7JSMWTU.mjs";import{b as c,c as v}from"./chunk-EP2SWQJT.mjs";var p=c(X());var h=c(v()),k=31,Y=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_scale;
uniform float u_thin;
uniform float u_bright;
uniform float u_depth;
uniform float u_ripple;
uniform float u_calm;
uniform vec2 u_at;
uniform vec3 u_page;
uniform vec3 u_low;
uniform vec3 u_high;
uniform vec3 u_ink;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1173));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

// Three wave trains a third of a turn apart. Where they sum to minus one the
// crests of all three cancel along a net of lines; bending the water first,
// and sliding each train's phase, makes that net waver, break and rejoin.
// Returns the distance from the net, 0 on a line.
float net(vec2 p, float t) {
  p += 0.46 * vec2(sin(p.y * 0.83 + t * 0.41), cos(p.x * 0.74 - t * 0.37));
  p += 0.23 * vec2(cos(p.y * 2.2 - t * 0.53 + p.x * 0.6), sin(p.x * 2.05 + t * 0.47 - p.y * 0.7));
  p += 0.08 * vec2(sin(p.y * 5.1 + t * 0.9), cos(p.x * 4.7 - t * 0.8));
  // The three phases sum to nearly nothing, which is what keeps the net
  // joined; the small slip left over opens and closes its crossings.
  float slip = 0.5 * sin(p.x * 0.31 - p.y * 0.27 + t * 0.33);
  float f = cos(p.x * 3.0 + t * 0.31 + slip)
          + cos(-1.5 * p.x + 2.598 * p.y - t * 0.27)
          + cos(-1.5 * p.x - 2.598 * p.y - t * 0.04);
  return abs(f + 1.0);
}

// The same net with one bend only, for the soft layer underneath.
float deepNet(vec2 p, float t) {
  p += 0.5 * vec2(sin(p.y * 0.9 + t * 0.4), cos(p.x * 0.8 - t * 0.35));
  float f = cos(p.x * 3.0 + t * 0.3) + cos(-1.5 * p.x + 2.598 * p.y - t * 0.26) + cos(-1.5 * p.x - 2.598 * p.y - t * 0.04);
  return abs(f + 1.0);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 centred = (frag - 0.5 * u_size) / u_size.y;
  float t = u_phase;
  vec2 p = centred * 7.5 / u_scale + t * vec2(0.035, 0.022);

  // The pointer's ripple: rings that travel outward and push the water.
  vec2 away = (frag - u_at) / u_size.y;
  float far = length(away);
  p += (away / (far + 0.0001)) * sin(far * 34.0 - t * 4.5) * exp(-far * 4.2) * smoothstep(0.0, 0.07, far) * 0.27 * u_ripple;

  float d = net(p, t);
  float core = exp(-d / u_thin);
  float halo = exp(-d / (u_thin * 5.5 + 0.12));
  // Broad patches where the pool is brighter, as under a moving surface.
  float patch = 0.62 + 0.38 * sin(p.x * 0.47 + t * 0.19) * sin(p.y * 0.41 - t * 0.15 + 1.3);
  float light = (core * 1.15 + halo * 0.34) * patch;

  float under = 0.0;
  if (u_depth > 0.5) {
    float d2 = deepNet(p * 0.46 + vec2(7.3, -2.1), t * 0.62 + 11.0);
    under = exp(-d2 / (u_thin * 2.4 + 0.1)) * 0.3 + exp(-d2 / 0.9) * 0.12;
  }

  float quiet = 1.0 - u_calm * exp(-(centred.x * centred.x / 0.5 + centred.y * centred.y / 0.11));
  light *= quiet * u_bright;
  under *= quiet * u_bright;

  float lum = dot(u_page, vec3(0.2126, 0.7152, 0.0722));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);

  // Dim web in the first colour, the bright lines in the second, the
  // crossings running on toward the text colour.
  vec3 tint = mix(u_low, u_high, smoothstep(0.3, 0.95, light));
  vec3 hot = mix(tint, u_ink, 0.55 * smoothstep(0.95, 1.5, light));
  vec3 lit = u_page + u_low * (0.05 * u_bright * quiet + under) + hot * min(light, 1.35);
  // On a light page the lines are ink, with much less of the soft halo.
  float line = (core * 1.1 + halo * 0.16) * patch * quiet * u_bright;
  vec3 inked = mix(u_page, u_low, clamp(under * 0.55, 0.0, 1.0));
  inked = mix(inked, mix(u_low, u_high, smoothstep(0.3, 0.95, line)), clamp(line, 0.0, 1.0));
  vec3 col = mix(inked, lit, dark);

  col += (hash(frag) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}
`;function N({scale:f=1,speed:d=1,sharpness:i=.6,brightness:x=1,color:m="var(--primary)",crestColor:_="var(--ring)",depth:R=!0,pointerRipple:P=!0,calm:E=.5,className:q,children:$}){let g=p.useRef(null),b=T(),L=p.useRef({phase:k,last:0,x:.5,y:.5,toX:.5,toY:.5,ripple:0,inside:!1});p.useEffect(()=>{if(b)return;let t=L.current,e=l=>{let o=g.current?.getBoundingClientRect();if(!o||!o.width||!o.height)return;let u=(l.clientX-o.left)/o.width,a=(l.clientY-o.top)/o.height;t.inside=u>=0&&a>=0&&u<=1&&a<=1,t.inside&&(t.toX=u,t.toY=1-a)},s=()=>{t.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",s),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",s),t.inside=!1}},[b]);let M=z(g,{fragment:Y,maxDpr:1.5,stillAt:k,uniforms(t){let e=L.current,s=g.current,l=performance.now(),o=e.last?Math.min((l-e.last)/1e3,.064):0;if(e.last=l,b)e.phase=k,e.ripple=0;else{e.phase+=o*d*1.25,e.ripple<.02&&e.inside&&(e.x=e.toX,e.y=e.toY);let a=1-Math.exp(-o*6);e.x+=(e.toX-e.x)*a,e.y+=(e.toY-e.y)*a,e.ripple+=((e.inside&&P?1:0)-e.ripple)*(1-Math.exp(-o*3))}let u=r(i);return{u_phase:e.phase,u_scale:r(f,.3,4),u_thin:.26-.225*Math.sqrt(u),u_bright:r(x,0,1.5),u_depth:R?1:0,u_ripple:e.ripple,u_calm:r(E),u_at:[e.x*(s?.width||1),e.y*(s?.height||1)],u_page:t("var(--background)"),u_low:t(m),u_high:t(_),u_ink:t("var(--foreground)")}}},[f,d,i,x,m,_,R,P,E]),y=Math.round(r(x,0,1.5)*30),S={backgroundImage:[`radial-gradient(60% 70% at 22% 24%, color-mix(in oklab, ${_} ${y}%, transparent), transparent 70%)`,`radial-gradient(70% 80% at 80% 78%, color-mix(in oklab, ${m} ${y+12}%, transparent), transparent 72%)`,`radial-gradient(50% 60% at 70% 18%, color-mix(in oklab, ${m} ${y}%, transparent), transparent 70%)`].join(", ")};return(0,h.jsxs)("div",{className:w("relative isolate overflow-hidden bg-background",q),children:[!M&&(0,h.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:S}),(0,h.jsx)("canvas",{ref:g,"aria-hidden":"true",className:w("absolute inset-0 -z-10 size-full",!M&&"hidden")}),$]})}var n=c(v());function A(f){let{thumb:d,...i}=f;return d?(0,n.jsx)(N,{...i,scale:(i.scale??1)*1.25,calm:0,className:"size-full"}):(0,n.jsx)(N,{...i,className:"grid place-items-center px-6 py-20 text-center",children:(0,n.jsxs)("div",{className:"max-w-2xl",children:[(0,n.jsx)("p",{className:"text-sm font-medium text-muted-foreground",children:"Harbor for clinics"}),(0,n.jsx)("h2",{className:"mt-3 text-display font-pack-display tracking-display text-balance",children:"Every slot filled, nobody chased"}),(0,n.jsx)("p",{className:"mx-auto mt-4 max-w-[44ch] text-body text-muted-foreground",children:"Patients book online and get a reminder the day before. Move the pointer to stir the water."}),(0,n.jsxs)("div",{className:"mt-7 flex flex-wrap items-center justify-center gap-3",children:[(0,n.jsx)("a",{href:"#start",className:"inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"Start a trial"}),(0,n.jsx)("a",{href:"#tour",className:"inline-flex h-11 items-center rounded-button border border-input bg-background px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"See a clinic's week"})]})]})})}export{A as default};
