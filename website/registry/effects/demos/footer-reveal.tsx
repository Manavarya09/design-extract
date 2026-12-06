import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { FooterReveal, type FooterRevealProps } from "../footer-reveal"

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

const link = "rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function StudioFooter({ large = false }: { large?: boolean }) {
  return (
    <div className={large ? "grid grid-cols-4 gap-8 px-10 pt-9 text-lg" : "grid grid-cols-2 gap-x-6 gap-y-5 px-6 pt-7 text-sm sm:grid-cols-4"}>
      <div>
        <p className="text-muted-foreground">Studio</p>
        <p className="mt-2">14 Quay Street</p>
        <p>Bristol BS1 4DJ</p>
      </div>
      <div>
        <p className="text-muted-foreground">Work</p>
        <p className="mt-2"><a href="#projects" className={link}>Projects</a></p>
        <p><a href="#journal" className={link}>Journal</a></p>
      </div>
      <div>
        <p className="text-muted-foreground">Elsewhere</p>
        <p className="mt-2"><a href="#newsletter" className={link}>Newsletter</a></p>
        <p><a href="#prints" className={link}>Print shop</a></p>
      </div>
      <div>
        <p className="text-muted-foreground">New projects</p>
        <a
          href="#hello"
          className="mt-2 inline-flex h-10 items-center rounded-button bg-primary px-4 font-medium text-primary-foreground shadow-[0_0.5rem_2rem_-0.5rem_color-mix(in_oklab,var(--primary)_80%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Write to us
        </a>
      </div>
    </div>
  )
}

export default function Demo({ thumb, ...props }: FooterRevealProps & { thumb?: boolean }) {
  const mark = React.useRef<HTMLDivElement>(null)
  // On a card the panel starts part of the way down, so the footer is already showing.
  React.useLayoutEffect(() => {
    const box = mark.current?.closest('[role="region"]')
    if (thumb && box) box.scrollTop = 150
  }, [thumb])

  if (thumb)
    return (
      <ScrollBox className="h-[630px]" label="A page lifting off its footer">
        <div ref={mark} />
        <FooterReveal {...props} revealHeight={Math.max(props.revealHeight ?? 440, 470)} footer={<StudioFooter large />}>
          <div className="px-10 pt-10 pb-12">
            <div className="grid h-[25rem] grid-cols-3 gap-5">
              {[5, 2, 0].map((kind, i) => (
                <div key={kind} className="overflow-hidden rounded-card border border-border">
                  <Plate kind={kind} swap={i === 1} />
                </div>
              ))}
            </div>
            <p className="mt-9 text-[5rem] leading-none font-pack-display tracking-display">Shall we talk?</p>
          </div>
        </FooterReveal>
      </ScrollBox>
    )

  return (
    <ScrollBox className="h-[36rem]" label="Northlight Studio, the end of the page; scroll to uncover the footer">
      <FooterReveal {...props} footer={<StudioFooter />}>
        <div className="mx-auto max-w-5xl px-6 pt-12 pb-14">
          <p className="text-sm text-muted-foreground">Northlight Studio, selected work</p>
          <h2 className="mt-3 max-w-[16ch] text-display font-pack-display tracking-display text-balance">Buildings for slow afternoons</h2>
          <p className="mt-4 max-w-[52ch] text-body text-muted-foreground">
            Scroll to the end of this panel. The page lifts away and the footer is already there underneath it.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {[
              { kind: 1, name: "Saltmarsh Library", place: "Norfolk, 2024" },
              { kind: 6, name: "Hollin Ridge cabins", place: "Cumbria, 2023" },
              { kind: 7, name: "Tide Rooms", place: "Pembrokeshire, 2022" },
            ].map((work, i) => (
              <figure key={work.name}>
                <div className="aspect-[4/5] overflow-hidden rounded-card border border-border">
                  <Plate kind={work.kind} swap={i === 1} />
                </div>
                <figcaption className="mt-3 flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">{work.name}</span>
                  <span className="text-muted-foreground">{work.place}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-14 max-w-[24ch] text-title font-pack-heading text-balance">
            We take on four projects a year. Two places are open for 2026.
          </p>
        </div>
      </FooterReveal>
    </ScrollBox>
  )
}
