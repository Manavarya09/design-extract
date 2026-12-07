import{a as S,i as B,j as p,l as $}from"./chunk-TQCXE7DO.mjs";import{a as C}from"./chunk-DI3CYIUS.mjs";import{a as V}from"./chunk-D7JSMWTU.mjs";import{b as x,c as N}from"./chunk-EP2SWQJT.mjs";var h=x(V());var w=x(N()),g=6,Z=`
uniform vec2 u_size;
uniform float u_dpr;
uniform float u_rings;
uniform float u_flat;
uniform float u_floor;
uniform float u_dark;
uniform vec4 u_d[${g}];
uniform vec2 u_e[${g}];
uniform vec3 u_page;
uniform vec3 u_ring;
uniform vec3 u_light;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 lay(vec3 base, vec3 c, float a) {
  return mix(mix(base, c, clamp(a, 0.0, 1.0)), base + c * a, u_dark);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y) / u_dpr;
  vec3 glow = vec3(0.0);   // colour of the crests, summed over the drops
  float crest = 0.0;
  vec2 bend = vec2(0.0);   // how far the floor seems to move under the rings
  vec2 squash = vec2(1.0, 1.0 / u_flat);
  for (int n = 0; n < ${g}; n++) {
    // u_d: where the drop fell (x, y), one over the gap between its rings, and its strength now.
    // u_e: how far its front has travelled, and its line width as a share of the gap.
    vec4 d = u_d[n];
    vec2 e = u_e[n];
    vec2 v = (p - d.xy) * squash;
    float inv = inversesqrt(dot(v, v) + 0.01);
    vec2 away = v * inv;
    float x = (1.0 / inv - e.x) * d.z;
    float inside = clamp((x + u_rings - 0.4) * 5.0, 0.0, 1.0) * clamp((0.6 - x) * 5.0, 0.0, 1.0);
    float side = x - floor(x + 0.5);
    float off = abs(side);
    float line = clamp((e.y * 0.5 - off) * u_dpr * 0.8 / d.z + 0.5, 0.0, 1.0);
    float near = max(0.0, 1.0 - off / (e.y * 3.0 + 0.12));
    float halo = near * near * 0.5 + (1.0 - 2.0 * off) * (1.0 - 2.0 * off) * 0.12;
    // Light comes from the upper left: that side of each ring takes the second colour.
    float lit = clamp(dot(away, vec2(-0.55, -0.83)) * 0.9 + 0.35, 0.0, 1.0);
    float amount = (line + halo) * d.w * inside * (1.0 + 0.14 * x);
    // The water the rings have crossed stays a little brighter until it settles.
    float pool = clamp(1.0 - x, 0.0, 1.0) * d.w * 0.16;
    glow += mix(u_ring, u_light, lit * lit) * amount + u_ring * pool;
    crest += amount + pool;
    bend += away * side * (1.0 - 2.0 * off) * 4.0 * d.w * inside;
  }

  // The floor: fine slanted lines, seen through the water and bent by it.
  vec2 f = p + bend * 9.0;
  float stripe = abs(fract((f.x + f.y * 2.2) / 24.0) - 0.5) * 24.0;
  float hatch = (1.0 - smoothstep(0.2, 1.5, stripe)) * u_floor;
  vec3 col = lay(u_page, u_ring, hatch * (0.3 + 1.6 * length(bend)));
  glow *= 1.5;
  crest *= 1.5;
  col = mix(mix(col, glow / max(crest, 0.0001), clamp(crest, 0.0, 1.0)), col + glow, u_dark);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.008;
  gl_FragColor = vec4(col, 1.0);
}
`;function L({speed:_=140,rings:y=4,maxRadius:f=280,lineWidth:P=2.4,ambient:R=.7,tilt:E=.4,trail:q=!0,floor:I=.5,color:W="var(--primary)",lightColor:T="var(--ring)",className:J,children:A}){let M=h.useRef(null),F=S(),X=h.useRef({drops:[],now:0,last:0,fallen:0,nextFall:.25,lastX:0,lastY:0,wasInside:!1}),Y=h.useRef({trail:q});Y.current.trail=q,h.useEffect(()=>{if(F)return;let n=X.current,e=i=>{let t=M.current?.getBoundingClientRect();if(!t)return null;let u=i.clientX-t.left,m=i.clientY-t.top;return u>=0&&m>=0&&u<=t.width&&m<=t.height?{x:u,y:m}:null},r=i=>{let t=e(i);t&&n.drops.push({...t,born:n.now,scale:1})},d=i=>{let t=e(i);t&&n.wasInside&&Y.current.trail&&Math.hypot(t.x-n.lastX,t.y-n.lastY)>60?(n.drops.push({...t,born:n.now,scale:.28}),n.lastX=t.x,n.lastY=t.y):t&&!n.wasInside&&(n.lastX=t.x,n.lastY=t.y),n.wasInside=!!t};return window.addEventListener("pointerdown",r,{passive:!0}),window.addEventListener("pointermove",d,{passive:!0}),()=>{window.removeEventListener("pointerdown",r),window.removeEventListener("pointermove",d)}},[F]);let G=B(M,{fragment:Z,uniforms(n){let e=X.current,r=M.current,d=r?.clientWidth||1,i=r?.clientHeight||1,t=Math.max(10,_),u=2*f/t,m=performance.now(),K=e.last?Math.min((m-e.last)/1e3,.064):0;e.last=m;let z;if(F){let o=$(61);e.now=0,z=[0,1,2,3].map(()=>({x:d*(.1+o()*.8),y:i*(.14+o()*.72),born:-(.3+o()*.35)*u,scale:.7+o()*.3}))}else{if(e.now+=K,R>0&&e.fallen===0)for(let a of[.55,.36,.2,.06]){let s=$(311+e.fallen*97);e.drops.push({x:d*(.1+s()*.8),y:i*(.14+s()*.72),born:e.now-a*u,scale:.65+s()*.35}),e.fallen+=1}if(R>0&&e.now>=e.nextFall){let a=$(311+e.fallen*97);e.drops.push({x:d*(.1+a()*.8),y:i*(.14+a()*.72),born:e.now,scale:.65+a()*.35}),e.fallen+=1,e.nextFall=e.now+Math.max(.3,R)}e.drops=e.drops.filter(a=>e.now-a.born<u*a.scale);let o=e.drops.filter(a=>a.scale>.5).slice(-(g-1)),c=e.drops.filter(a=>a.scale<=.5).slice(-(g-o.length));z=o.concat(c)}let k=n("var(--background)"),b={u_dpr:r&&r.clientWidth?r.width/r.clientWidth:1,u_rings:p(Math.round(y),1,6),u_flat:1-p(E,0,.85),u_floor:p(I),u_dark:k[0]*.3+k[1]*.59+k[2]*.11<.4?1:0,u_page:k,u_ring:n(W),u_light:n(T)};for(let o=0;o<g;o++){let c=z[o];if(!c){b[`u_d[${o}]`]=[0,0,1,0],b[`u_e[${o}]`]=[0,1];continue}let a=Math.max(20,f)*c.scale,s=p((e.now-c.born)/(u*c.scale)),Q=a*(1-(1-s)*(1-s)),H=(9+a*.13)*(.5+.9*s),U=Math.sqrt(1-s)*(1-s*s)*Math.min(1,s*12)*(.55+.45*c.scale);b[`u_d[${o}]`]=[c.x,c.y,1/H,U],b[`u_e[${o}]`]=[Q,Math.max(.7,Math.max(.4,P)*(1-.6*s))/H]}return b}},[_,y,f,P,R,E,I,W,T]),D=`color-mix(in oklab, ${W} 55%, transparent)`,O=Math.round((1-p(E,0,.85))*100),v=(n,e,r)=>`radial-gradient(ellipse ${r}px ${Math.round(r*O/100)}px at ${n}% ${e}%, transparent calc(100% - 2px), ${D} calc(100% - 1.5px), ${D} calc(100% - 0.5px), transparent 100%)`,j=[v(26,34,120),v(26,34,84),v(72,62,150),v(72,62,108),v(72,62,70)].join(", ");return(0,w.jsxs)("div",{className:C("relative isolate overflow-hidden bg-background",J),children:[(0,w.jsx)("div",{"aria-hidden":"true",className:"absolute inset-0 -z-10",style:{backgroundImage:j}}),(0,w.jsx)("canvas",{ref:M,"aria-hidden":"true",className:C("pointer-events-none absolute inset-0 -z-10 size-full",!G&&"hidden")}),A]})}var l=x(N());function ee(_){let{thumb:y,...f}=_;return y?(0,l.jsx)(L,{...f,className:"size-full"}):(0,l.jsx)(L,{...f,className:"grid items-end px-6 py-14 sm:px-12",children:(0,l.jsxs)("div",{className:"max-w-md",children:[(0,l.jsx)("h2",{className:"text-title font-pack-heading tracking-display text-balance",children:"Be first in line when a slot opens"}),(0,l.jsx)("p",{className:"mt-3 max-w-[42ch] text-body text-muted-foreground",children:"Join the waiting list and Harbor texts you the moment someone cancels. Click anywhere to drop a ring."}),(0,l.jsxs)("form",{className:"mt-6 flex flex-col gap-3 sm:flex-row",action:"#waiting-list",children:[(0,l.jsx)("label",{className:"sr-only",htmlFor:"fx-water-rings-phone",children:"Mobile number"}),(0,l.jsx)("input",{id:"fx-water-rings-phone",type:"tel",name:"phone",placeholder:"Mobile number",autoComplete:"off",className:"h-11 w-full min-w-0 shrink-0 rounded-button sm:w-auto sm:flex-1 border border-input bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"}),(0,l.jsx)("button",{type:"button",className:"inline-flex h-11 items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",children:"Join the list"})]})]})})}export{ee as default};
