import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { CounterScrollColumns, type CounterScrollColumnsProps } from "../counter-scroll-columns"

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

const work = [
  ["Saltmarsh Library", "2025"],
  ["Orbit Coffee", "2025"],
  ["Hollin Ridge", "2024"],
  ["Tide Rooms", "2024"],
  ["Pale Fire Records", "2024"],
  ["Stack House", "2023"],
  ["Lantern Quarter", "2023"],
  ["Ribbon Works", "2023"],
  ["Low Sun Bakery", "2022"],
  ["Night Ferry", "2022"],
  ["Common Thread", "2021"],
  ["Halfmoon Press", "2021"],
]
const kinds = [1, 2, 6, 7, 5, 4, 0, 3, 5, 6, 3, 2]

function Cards({ large = false }: { large?: boolean }) {
  return work.map(([name, year], i) => (
    <a
      key={name}
      href={`#work-${i + 1}`}
      className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-card shadow-[0_1.5rem_3rem_-1.75rem_color-mix(in_oklab,var(--primary)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span className="block min-h-0 flex-1">
        <Plate kind={kinds[i]} swap={i % 3 === 1} />
      </span>
      <span className={large ? "flex items-baseline justify-between gap-2 px-4 py-3 text-lg" : "flex items-baseline justify-between gap-2 px-3 py-2.5 text-xs sm:text-sm"}>
        <span className="truncate font-medium">{name}</span>
        <span className="text-muted-foreground tabular-nums">{year}</span>
      </span>
    </a>
  ))
}

const panel =
  "rounded-card border border-border bg-card shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_25%,transparent),0_2rem_5rem_-1rem_color-mix(in_oklab,var(--primary)_75%,transparent)]"

export default function Demo({ thumb, ...props }: CounterScrollColumnsProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <ScrollBox className="h-[630px]" label="Project cards in columns that travel in opposite directions">
        <div className="px-8">
          <CounterScrollColumns
            {...props}
            caption={
              <div className={`${panel} px-9 py-7 text-center`}>
                <p className="text-[3.25rem] leading-none font-pack-display tracking-display">Selected work</p>
                <p className="mt-3 text-xl text-muted-foreground">Twelve projects, 2021 to 2025</p>
              </div>
            }
          >
            {Cards({ large: true })}
          </CounterScrollColumns>
        </div>
      </ScrollBox>
    )

  return (
    <ScrollBox className="h-[36rem]" label="Fieldnote Studio, selected work; scroll to move the columns">
      <div className="mx-auto max-w-5xl px-6">
        <div className="pt-12 pb-10">
          <p className="text-sm text-muted-foreground">Fieldnote Studio</p>
          <h2 className="mt-3 max-w-[18ch] text-display font-pack-display tracking-display text-balance">Identity and print for places with a story</h2>
          <p className="mt-4 text-body text-muted-foreground">Scroll this panel. The columns pass each other while the section stays put.</p>
        </div>
        <CounterScrollColumns
          {...props}
          caption={
            <div className={`${panel} max-w-[17rem] p-5 text-center sm:p-6`}>
              <p className="text-sm text-muted-foreground">2021 to 2025</p>
              <h3 className="mt-1 text-title font-pack-heading">Selected work</h3>
              <p className="mt-2 text-sm text-muted-foreground">Twelve projects for libraries, bakeries, record labels and one ferry.</p>
              <a
                href="#all-work"
                className="mt-4 inline-flex h-10 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                See every project
              </a>
            </div>
          }
        >
          {Cards({})}
        </CounterScrollColumns>
        <div className="py-14">
          <p className="max-w-[26ch] text-title font-pack-heading text-balance">Each project starts with a week on site, a notebook and a camera.</p>
        </div>
      </div>
    </ScrollBox>
  )
}
