import * as React from "react"

import { CurtainWipe, type CurtainView, type CurtainWipeProps } from "../curtain-wipe"

const P = "var(--primary)"
const R = "var(--ring)"
const B = "var(--background)"
const F = "var(--foreground)"
const mix = (a: string, pct: number, b = "transparent") => `color-mix(in oklab, ${a} ${pct}%, ${b})`

// A "photograph" drawn in code: one of eight small scenes in the theme's two
// accents, with film grain over it. `swap` trades the accents round.
function Plate({ kind = 0, swap = false, className = "" }: { kind?: number; swap?: boolean; className?: string }) {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const a = swap ? R : P
  const b = swap ? P : R
  const k = ((kind % 8) + 8) % 8
  const lit = mix(b, 90, F)
  const paint = (color: string) => ({ fill: color })
  let scene: React.ReactNode = null
  if (k === 0)
    scene = (
      <>
        <circle cx="205" cy="150" r="130" fill={`url(#${id}g)`} />
        <circle cx="205" cy="150" r="42" style={paint(lit)} />
        <path d="M0 270C60 230 120 250 170 280S260 300 300 250V400H0Z" style={paint(mix(a, 62, B))} />
        <path d="M0 320C70 280 150 330 210 310S280 290 300 310V400H0Z" style={paint(mix(a, 40, B))} />
        <path d="M0 365C80 340 160 380 300 345V400H0Z" style={paint(mix(a, 20, B))} />
      </>
    )
  else if (k === 1)
    scene = (
      <>
        <rect width="300" height="400" fill={`url(#${id}d)`} opacity="0.6" />
        {[mix(a, 48, B), mix(a, 88, B), mix(b, 55, a), lit].map((color, i) => {
          const w = 224 - i * 54
          return <path key={i} d={`M${150 - w / 2} 400V${150 + i * 38 + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V400Z`} style={paint(color)} />
        })}
        <path d="M0 372H300V400H0Z" style={paint(mix(a, 16, B))} opacity="0.7" />
      </>
    )
  else if (k === 2)
    scene = (
      <>
        <rect width="300" height="400" fill={`url(#${id}d)`} />
        <circle cx="150" cy="205" r="170" fill={`url(#${id}g)`} opacity="0.55" />
        <circle cx="150" cy="205" r="92" fill={`url(#${id}o)`} />
        <ellipse cx="150" cy="205" rx="142" ry="34" fill="none" strokeWidth="1.5" style={{ stroke: lit }} transform="rotate(-18 150 205)" />
        <circle cx="266" cy="150" r="7" style={paint(lit)} />
      </>
    )
  else if (k === 3)
    scene = (
      <>
        {[mix(a, 85, B), mix(b, 70, a), mix(a, 45, B), lit, mix(a, 65, B), mix(b, 45, a)].map((color, i) => {
          const x = i * 50
          return <path key={i} d={`M${x} 0C${x + 44} 130 ${x - 44} 270 ${x} 400H${x + 51}C${x + 7} 270 ${x + 95} 130 ${x + 51} 0Z`} style={paint(color)} />
        })}
        <rect width="300" height="400" fill={`url(#${id}d)`} opacity="0.35" />
      </>
    )
  else if (k === 4)
    scene = (
      <>
        <rect width="300" height="400" fill={`url(#${id}d)`} opacity="0.7" />
        <circle cx="232" cy="92" r="110" fill={`url(#${id}g)`} opacity="0.8" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x={48 + i * 24} y={344 - i * 58} width={196 - i * 30} height="58" style={paint(mix(a, 34 + i * 14, B))} />
            <rect x={48 + i * 24} y={344 - i * 58} width={196 - i * 30} height="5" style={paint(lit)} opacity={0.35 + i * 0.16} />
          </g>
        ))}
      </>
    )
  else if (k === 5)
    scene = (
      <>
        <circle cx="150" cy="236" r="180" fill={`url(#${id}g)`} opacity="0.6" />
        {[150, 118, 86, 54].map((r, i) => (
          <circle key={r} cx="150" cy="236" r={r} fill="none" strokeWidth="15" style={{ stroke: i % 2 ? mix(a, 80, B) : mix(b, 80 - i * 8, a) }} />
        ))}
        <circle cx="150" cy="236" r="26" style={paint(lit)} />
        <rect y="240" width="300" height="160" style={paint(mix(a, 22, B))} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={70 + i * 16} y={262 + i * 26} width={160 - i * 32} height="4" rx="2" style={paint(lit)} opacity={0.75 - i * 0.16} />
        ))}
      </>
    )
  else if (k === 6)
    scene = (
      <>
        <circle cx="222" cy="98" r="90" fill={`url(#${id}g)`} opacity="0.5" />
        <path d="M210 62a38 38 0 1 0 34 58 30 30 0 1 1-34-58Z" style={paint(lit)} />
        <path d="M-20 400 92 188 204 400Z" style={paint(mix(a, 62, B))} />
        <path d="M92 188 204 400H128Z" style={paint(mix(a, 44, B))} />
        <path d="M108 400 218 246 330 400Z" style={paint(mix(a, 34, B))} />
        <path d="M-40 400 44 306 140 400Z" style={paint(mix(a, 18, B))} />
      </>
    )
  else
    scene = (
      <>
        <circle cx="96" cy="84" r="100" fill={`url(#${id}g)`} opacity="0.8" />
        <circle cx="96" cy="84" r="30" style={paint(lit)} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const y = 120 + i * 44
          return <path key={i} d={`M0 ${y}C75 ${y - 30} 75 ${y + 30} 150 ${y}S225 ${y - 30} 300 ${y}V400H0Z`} style={paint(i < 3 ? mix(b, 78 - i * 22, a) : mix(a, 96 - (i - 3) * 22, B))} />
        })}
      </>
    )
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={`block h-full w-full ${className}`}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" style={{ stopColor: mix(a, 30, B) }} />
          <stop offset="0.55" style={{ stopColor: mix(a, 78, B) }} />
          <stop offset="1" style={{ stopColor: mix(b, 70, a) }} />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" style={{ stopColor: lit }} />
          <stop offset="0.4" style={{ stopColor: mix(b, 60, a), stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: b, stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`${id}o`} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" style={{ stopColor: lit }} />
          <stop offset="0.5" style={{ stopColor: a }} />
          <stop offset="1" style={{ stopColor: mix(a, 25, B) }} />
        </radialGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: mix(a, 55, B) }} />
          <stop offset="1" style={{ stopColor: mix(a, 12, B) }} />
        </linearGradient>
        <filter id={`${id}n`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={k + 3} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.4 0 0 0 -0.45" result="m" />
          <feFlood style={{ floodColor: F }} />
          <feComposite operator="in" in2="m" />
        </filter>
      </defs>
      <rect width="300" height="400" fill={`url(#${id}s)`} />
      {scene}
      <rect width="300" height="400" filter={`url(#${id}n)`} opacity="0.2" />
    </svg>
  )
}

const projects = [
  { title: "Saltmarsh Library", kind: 1, swap: false, place: "Norfolk, 2025", body: "A reading room on stilts over the reed beds, with a signage system cut from the same larch as the walls.", facts: ["Identity", "Wayfinding", "14 months"] },
  { title: "Orbit Coffee", kind: 2, swap: true, place: "Leeds, 2024", body: "Nine cafes, one roastery and a bag that tells you which week the beans were roasted.", facts: ["Packaging", "Interiors", "9 sites"] },
  { title: "Night Ferry", kind: 7, swap: false, place: "Oban, 2023", body: "Timetables, tickets and deck plans for the last sleeper crossing on the west coast.", facts: ["Print", "Signage", "3 vessels"] },
]

function views(large: boolean): CurtainView[] {
  return projects.map((project, i) => ({
    title: project.title,
    content: (
      <div className={large ? "grid h-[34rem] grid-cols-[1.1fr_1fr]" : "grid sm:min-h-[25rem] sm:grid-cols-[1.15fr_1fr]"}>
        <div className={large ? "grid content-center gap-5 p-10" : "grid content-center gap-3 p-6 sm:p-9"}>
          <p data-rise className={large ? "text-xl text-muted-foreground" : "text-sm text-muted-foreground"}>
            <span className="tabular-nums">0{i + 1}</span> <span className="mx-1">/</span> {project.place}
          </p>
          <h3 data-rise className={large ? "text-[4.5rem] leading-[0.95] font-pack-display tracking-display text-balance" : "text-display font-pack-display tracking-display text-balance"}>
            {project.title}
          </h3>
          {large ? null : (
            <p data-rise className="max-w-[40ch] text-body text-muted-foreground">
              {project.body}
            </p>
          )}
          <ul data-rise className={large ? "flex flex-wrap gap-2.5 text-lg" : "mt-1 flex flex-wrap gap-2 text-xs sm:text-sm"}>
            {project.facts.map((fact) => (
              <li key={fact} className="rounded-button border border-input px-3 py-1 text-muted-foreground">
                {fact}
              </li>
            ))}
          </ul>
        </div>
        <div data-rise className={large ? "p-5 pl-0" : "h-56 p-4 pt-0 sm:h-auto sm:p-4 sm:pl-0"}>
          <div className="h-full overflow-hidden rounded-card border border-border shadow-[0_1.5rem_4rem_-1.5rem_color-mix(in_oklab,var(--primary)_70%,transparent)]">
            <Plate kind={project.kind} swap={project.swap} />
          </div>
        </div>
      </div>
    ),
  }))
}

export default function Demo({ thumb, ...props }: CurtainWipeProps & { thumb?: boolean }) {
  const small = React.useMemo(() => views(false), [])
  const large = React.useMemo(() => views(true), [])
  if (thumb)
    return (
      <div className="grid place-items-center p-10">
        <CurtainWipe {...props} views={large} controls={false} autoplay={1.1} className="w-full" />
      </div>
    )
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="w-full max-w-4xl">
        <p className="text-sm text-muted-foreground">Fieldnote Studio, case studies</p>
        <p className="mt-2 mb-6 max-w-[52ch] text-body text-muted-foreground">
          Use the arrows under the box to move between projects. It also changes by itself until you touch it.
        </p>
        <CurtainWipe {...props} views={small} autoplay={3} />
      </div>
    </div>
  )
}
