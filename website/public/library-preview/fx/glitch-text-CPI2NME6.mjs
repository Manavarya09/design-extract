import{a as r}from"./chunk-3NIA5UDJ.mjs";import{b as c,c as i}from"./chunk-ZMZEF7OO.mjs";var a=c(i()),y=`@media (prefers-reduced-motion: no-preference) {
@keyframes fx-glitch-text-a {
  0%, 78%, 100% { transform: translate(calc(var(--fx-x) * var(--fx-rest) * -1), 0); }
  80% { transform: translate(calc(var(--fx-x) * -1), calc(var(--fx-y) * -1)); }
  83% { transform: translate(calc(var(--fx-x) * 0.8), var(--fx-y)); }
  86% { transform: translate(calc(var(--fx-x) * -0.6), 0); }
  89% { transform: translate(calc(var(--fx-x) * 1.6), calc(var(--fx-y) * -1)); }
  92% { transform: translate(calc(var(--fx-x) * -0.3), var(--fx-y)); }
  95% { transform: translate(calc(var(--fx-x) * 0.5), 0); }
}
@keyframes fx-glitch-text-b {
  0%, 76%, 100% { transform: translate(calc(var(--fx-x) * var(--fx-rest)), 0); }
  78% { transform: translate(var(--fx-x), var(--fx-y)); }
  82% { transform: translate(calc(var(--fx-x) * -1), calc(var(--fx-y) * -1)); }
  85% { transform: translate(calc(var(--fx-x) * 0.8), 0); }
  88% { transform: translate(calc(var(--fx-x) * -1.4), var(--fx-y)); }
  91% { transform: translate(calc(var(--fx-x) * 0.4), calc(var(--fx-y) * -1)); }
  94% { transform: translate(calc(var(--fx-x) * -0.5), 0); }
}
@keyframes fx-glitch-text-band {
  0%, 79%, 100% { opacity: 0; transform: none; clip-path: inset(0 0 100% 0); }
  80% { opacity: 1; transform: translateX(calc(var(--fx-x) * 3)); clip-path: inset(12% 0 64% 0); }
  84% { opacity: 1; transform: translateX(calc(var(--fx-x) * -4)); clip-path: inset(58% 0 20% 0); }
  88% { opacity: 1; transform: translateX(calc(var(--fx-x) * 2.4)); clip-path: inset(34% 0 50% 0); }
  91% { opacity: 1; transform: translateX(calc(var(--fx-x) * -2)); clip-path: inset(72% 0 6% 0); }
  94% { opacity: 0; transform: none; clip-path: inset(0 0 100% 0); }
}
@keyframes fx-glitch-text-cut {
  0%, 79%, 100% { clip-path: polygon(0 0, 100% 0, 100% 0%, 0 0%, 0 0%, 100% 0%, 100% 100%, 0 100%); }
  80% { clip-path: polygon(0 0, 100% 0, 100% 12%, 0 12%, 0 36%, 100% 36%, 100% 100%, 0 100%); }
  84% { clip-path: polygon(0 0, 100% 0, 100% 58%, 0 58%, 0 80%, 100% 80%, 100% 100%, 0 100%); }
  88% { clip-path: polygon(0 0, 100% 0, 100% 34%, 0 34%, 0 50%, 100% 50%, 100% 100%, 0 100%); }
  91% { clip-path: polygon(0 0, 100% 0, 100% 72%, 0 72%, 0 94%, 100% 94%, 100% 100%, 0 100%); }
  94% { clip-path: polygon(0 0, 100% 0, 100% 0%, 0 0%, 0 0%, 100% 0%, 100% 100%, 0 100%); }
}
.fx-glitch-text-a { animation: fx-glitch-text-a var(--fx-time) steps(1, end) infinite; }
.fx-glitch-text-b { animation: fx-glitch-text-b var(--fx-time) steps(1, end) infinite; }
.fx-glitch-text-band { animation: fx-glitch-text-band var(--fx-time) steps(1, end) infinite; }
.fx-glitch-text-cut { animation: fx-glitch-text-cut var(--fx-time) steps(1, end) infinite; }
}`;function x({text:e="No more no-shows",intensity:l=5,duration:n=2.5,fringe:h=.5,slices:o=!0,color:f="var(--primary)",secondColor:m="var(--ring)",as:d="span",className:v}){let p=Math.max(l,0)*.012,s="col-start-1 row-start-1 select-none";return(0,a.jsxs)(d,{className:r("relative inline-grid",v),style:{"--fx-x":`${p}em`,"--fx-y":`${Math.max(p*.35,.008)}em`,"--fx-rest":Math.min(Math.max(h,0),1),"--fx-time":`${Math.max(n,.3)}s`},children:[(0,a.jsx)("style",{children:y}),(0,a.jsx)("span",{"aria-hidden":"true",className:r(s,"fx-glitch-text-a"),style:{color:f,transform:"translate(calc(var(--fx-x) * var(--fx-rest) * -1), 0)",textShadow:`-0.1em 0 0.4em color-mix(in oklab, ${f} 65%, transparent)`},children:e}),(0,a.jsx)("span",{"aria-hidden":"true",className:r(s,"fx-glitch-text-b"),style:{color:m,transform:"translate(calc(var(--fx-x) * var(--fx-rest)), 0)",textShadow:`0.1em 0 0.4em color-mix(in oklab, ${m} 40%, transparent)`},children:e}),(0,a.jsx)("span",{className:r(s,"relative select-auto",o&&"fx-glitch-text-cut"),children:e}),o?(0,a.jsx)("span",{"aria-hidden":"true",className:r(s,"fx-glitch-text-band relative opacity-0 motion-reduce:hidden"),children:e}):null]})}var t=c(i());function g(e){let{thumb:l,...n}=e;return l?(0,t.jsx)("div",{className:"grid place-items-center overflow-hidden px-10 text-center",children:(0,t.jsx)(x,{...n,as:"p",className:"text-[7.5rem] leading-[0.95] font-pack-display tracking-display text-balance"})}):(0,t.jsx)("div",{className:"grid place-items-center overflow-hidden px-6 py-16 text-center",children:(0,t.jsxs)("div",{className:"max-w-3xl",children:[(0,t.jsx)("p",{className:"text-sm text-muted-foreground",children:"Harbor reminders"}),(0,t.jsx)(x,{...n,as:"h2",className:"mt-4 text-display font-pack-display tracking-display text-balance"}),(0,t.jsx)("p",{className:"mx-auto mt-5 max-w-[44ch] text-body text-muted-foreground",children:"A text the day before and one tap to confirm. Empty chairs get offered to the waiting list."})]})})}export{g as default};
