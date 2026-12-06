import{a as P,i as L,j as c}from"./chunk-UPA5SK2L.mjs";import{a as y}from"./chunk-3NIA5UDJ.mjs";import{a as X}from"./chunk-3QU6OLRX.mjs";import{b as p,c as x}from"./chunk-ZMZEF7OO.mjs";var h=p(X());var g=p(x()),k=14,Y=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_size;
uniform float u_time;
uniform float u_phase;
uniform float u_pitch;
uniform float u_angle;
uniform float u_wave;
uniform float u_contrast;
uniform float u_screens;
uniform float u_swell;
uniform float u_calm;
uniform vec2 u_at;
uniform vec3 u_page;
uniform vec3 u_low;
uniform vec3 u_high;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1173));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

// The light: broad bands that bend as they cross, 0 in the trough, 1 at the crest.
float tide(vec2 frag) {
  vec2 p = (frag - 0.5 * u_size) / u_size.y;
  vec2 q = p / u_wave;
  float t = u_phase;
  q += 0.24 * vec2(sin(q.y * 2.3 + t * 0.21), cos(q.x * 1.9 - t * 0.17));
  float v = 0.58 * sin(q.x * 4.3 + q.y * 2.5 - t * 0.55)
          + 0.27 * sin(-q.x * 1.7 + q.y * 5.4 + t * 0.36 + 1.7)
          + 0.15 * sin(length(q - vec2(0.5, -0.35)) * 8.0 - t * 0.62);
  v = clamp(0.5 + 0.5 * v * u_contrast, 0.0, 1.0);
  v = v * v * (3.0 - 2.0 * v);
  v = pow(v, 1.9);
  vec2 d = (frag - u_at) / u_size.y;
  v += u_swell * 0.62 * exp(-dot(d, d) * 22.0);
  v *= 1.0 - u_calm * exp(-(p.x * p.x / 0.5 + p.y * p.y / 0.11));
  return clamp(v, 0.0, 1.0);
}

// One screen of dots: how much of the pixel the nearest dot covers. The
// light changes slowly next to the dot pitch, so every dot near a pixel has
// the size the light gives at that pixel, and the nearest one decides.
float plate(vec2 frag, float angle, vec2 nudge, float v) {
  float c = cos(angle);
  float s = sin(angle);
  vec2 rel = (frag - 0.5 * u_size) / u_pitch;
  vec2 g = vec2(c * rel.x + s * rel.y, -s * rel.x + c * rel.y) + nudge;
  vec2 local = fract(g) - 0.5;
  float radius = (0.04 + 0.545 * pow(v, 0.78)) * step(0.004, v);
  return clamp(0.5 - (length(local) - radius) * u_pitch, 0.0, 1.0);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float lum = dot(u_page, vec3(0.2126, 0.7152, 0.0722));
  float dark = 1.0 - smoothstep(0.3, 0.6, lum);
  float glow = tide(frag);

  // A breath of colour under the dots, so the troughs are not flat.
  vec3 col = mix(u_page, u_low, 0.05 + 0.07 * glow * dark);

  float one = plate(frag, u_angle, vec2(0.0), glow);
  if (u_screens < 1.5) {
    float k = smoothstep(0.5, 0.95, glow);
    vec3 ink = mix(u_low, u_high, k);
    // Keep the middle of the run from going grey.
    ink = mix(vec3(dot(ink, vec3(0.2126, 0.7152, 0.0722))), ink, 1.0 + 1.2 * k * (1.0 - k));
    col = mix(col, ink, one);
  } else {
    float two = plate(frag, u_angle + 0.5236, vec2(0.37, 0.19), smoothstep(0.35, 1.0, glow));
    col = mix(col, u_low, one * 0.92);
    vec3 lit = mix(col, u_high, two * 0.94);
    vec3 inked = col * mix(vec3(1.0), u_high, two);
    col = mix(inked, lit, dark);
  }

  // On a dark page the crest gives off a little light of its own.
  col += dark * mix(u_low, u_high, glow) * glow * glow * 0.09;

  col += (hash(frag) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}
`;function N({pitch:u=14,angle:d=28,waveScale:n=1,speed:i=1,contrast:R=1.1,color:s="var(--primary)",crestColor:_="var(--ring)",screens:T=1,pointerSwell:z=!0,calm:E=.5,className:S,children:A}){let v=h.useRef(null),w=P(),H=h.useRef({phase:k,last:0,x:.5,y:.5,toX:.5,toY:.5,swell:0,inside:!1});h.useEffect(()=>{if(w)return;let a=H.current,e=f=>{let o=v.current?.getBoundingClientRect();if(!o||!o.width||!o.height)return;let m=(f.clientX-o.left)/o.width,r=(f.clientY-o.top)/o.height;a.inside=m>=0&&r>=0&&m<=1&&r<=1,a.inside&&(a.toX=m,a.toY=1-r)},l=()=>{a.inside=!1};return window.addEventListener("pointermove",e,{passive:!0}),document.documentElement.addEventListener("pointerleave",l),()=>{window.removeEventListener("pointermove",e),document.documentElement.removeEventListener("pointerleave",l),a.inside=!1}},[w]);let q=L(v,{fragment:Y,maxDpr:1.5,stillAt:k,uniforms(a){let e=H.current,l=v.current,f=l?.width||1,o=l?.height||1,m=l&&l.clientWidth?f/l.clientWidth:1,r=performance.now(),b=e.last?Math.min((r-e.last)/1e3,.064):0;if(e.last=r,w)e.phase=k,e.swell=0;else{e.phase+=b*i*1.5,e.swell<.02&&e.inside&&(e.x=e.toX,e.y=e.toY);let $=1-Math.exp(-b*7);e.x+=(e.toX-e.x)*$,e.y+=(e.toY-e.y)*$,e.swell+=((e.inside&&z?1:0)-e.swell)*(1-Math.exp(-b*3.5))}return{u_phase:e.phase,u_pitch:c(u,5,80)*m,u_angle:d*Math.PI/180,u_wave:c(n,.25,4),u_contrast:c(R,.3,4),u_screens:T===2?2:1,u_swell:e.swell,u_calm:c(E),u_at:[e.x*f,e.y*o],u_page:a("var(--background)"),u_low:a(s),u_high:a(_)}}},[u,d,n,i,R,s,_,T,z,E]),M=c(u,5,80),I={backgroundImage:["radial-gradient(circle at center, var(--background) 0 28%, transparent 30%)",`linear-gradient(${118+d}deg, color-mix(in oklab, ${s} 22%, transparent) 0%, ${s} 34%, ${_} 52%, ${s} 70%, color-mix(in oklab, ${s} 22%, transparent) 100%)`].join(", "),backgroundSize:`${M}px ${M}px, 100% 100%`};return(0,g.jsxs)("div",{className:y("relative isolate overflow-hidden bg-background",S),children:[!q&&(0,g.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10 opacity-70",style:I}),(0,g.jsx)("canvas",{ref:v,"aria-hidden":"true",className:y("absolute inset-0 -z-10 size-full",!q&&"hidden")}),A]})}var t=p(x()),C=[{value:"41%",label:"fewer missed appointments"},{value:"3 min",label:"to fill a cancelled slot"},{value:"9 in 10",label:"bookings made online"}];function F(u){let{thumb:d,...n}=u;return d?(0,t.jsx)(N,{...n,pitch:(n.pitch??14)*1.3,waveScale:(n.waveScale??1)*.8,calm:0,className:"size-full"}):(0,t.jsx)(N,{...n,calm:0,className:"grid place-items-center px-6 py-16",children:(0,t.jsxs)("div",{className:"w-full max-w-3xl rounded-card border border-border bg-card p-6 sm:p-10",children:[(0,t.jsx)("p",{className:"text-sm font-medium text-muted-foreground",children:"Harbor clinics, last quarter"}),(0,t.jsx)("h2",{className:"mt-2 max-w-[22ch] text-title font-pack-heading text-balance",children:"The diary stays full without anyone chasing it"}),(0,t.jsx)("dl",{className:"mt-8 grid gap-6 border-t border-border pt-8 sm:grid-cols-3",children:C.map(i=>(0,t.jsxs)("div",{className:"flex flex-col-reverse gap-1",children:[(0,t.jsx)("dt",{className:"text-sm text-muted-foreground",children:i.label}),(0,t.jsx)("dd",{className:"text-title font-pack-display tracking-display",children:i.value})]},i.label))}),(0,t.jsx)("p",{className:"mt-8 text-sm text-muted-foreground",children:"Move the pointer over the dots to raise a swell."})]})})}export{F as default};
