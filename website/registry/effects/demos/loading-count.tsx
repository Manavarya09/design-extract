import * as React from "react"

import { LoadingCount, type LoadingCountProps } from "../loading-count"

const mix = (a: string, share: number, b: string) => `color-mix(in oklab, ${a} ${share}%, ${b})`
const blend = (a: string, share: number, b: string) => `color-mix(in oklch, ${a} ${share}%, ${b})`
const A = "var(--primary)"
const B = "var(--ring)"
const PAGE = "var(--background)"

// The studio's lead picture, drawn here: dunes under a low sun, with grain.
function Dunes({ className }: { className?: string }) {
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: mix(A, 78, PAGE) }} />
          <stop offset="0.55" style={{ stopColor: blend(A, 55, B) }} />
          <stop offset="1" style={{ stopColor: mix(B, 85, PAGE) }} />
        </linearGradient>
        <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="34" />
        </filter>
        <filter id={`${id}-grain`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0.55 0" />
        </filter>
      </defs>
      <rect width="800" height="500" fill={`url(#${id}-sky)`} />
      <circle cx="560" cy="210" r="130" style={{ fill: B }} opacity="0.45" filter={`url(#${id}-soft)`} />
      <circle cx="560" cy="210" r="64" style={{ fill: B }} />
      <path d="M0 330C140 280 280 300 420 335S680 380 800 315V500H0Z" style={{ fill: mix(A, 72, PAGE) }} />
      <path d="M0 395C180 345 340 410 500 385S720 350 800 385V500H0Z" style={{ fill: mix(A, 46, PAGE) }} />
      <path d="M0 455C220 420 460 475 800 432V500H0Z" style={{ fill: mix(A, 22, PAGE) }} />
      <rect width="800" height="500" filter={`url(#${id}-grain)`} opacity="0.4" style={{ mixBlendMode: "overlay" }} />
    </svg>
  )
}

const link = "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export default function Demo(props: LoadingCountProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  const [run, setRun] = React.useState(0)

  if (thumb) {
    return (
      <LoadingCount {...rest} loop className="h-screen">
        <div className="relative h-full">
          <Dunes className="absolute inset-0 size-full" />
          <p className="absolute inset-x-10 bottom-8 font-pack-display text-[7.5rem] leading-none tracking-display text-primary-foreground">
            Fenwick Lowe
          </p>
        </div>
      </LoadingCount>
    )
  }

  // A new key starts the opener again when a control changes.
  return (
    <LoadingCount key={`${run}-${JSON.stringify(rest)}`} {...rest} className="min-h-[36rem]">
      <div className="flex h-full min-h-[36rem] flex-col gap-8 px-6 py-6 sm:px-10 sm:py-8">
        <nav aria-label="Studio" className="flex items-center justify-between gap-4 text-sm">
          <span className="font-pack-heading">Fenwick Lowe</span>
          <span className="flex gap-5 text-muted-foreground">
            <a href="#work" className={link}>Work</a>
            <a href="#studio" className={link}>Studio</a>
            <a href="#contact" className={link}>Contact</a>
          </span>
        </nav>
        <div className="grid flex-1 items-end gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="text-sm text-muted-foreground">Design studio, Bristol</p>
            <h2 className="mt-3 text-display font-pack-display tracking-display text-balance">
              Identities and websites for people who make things
            </h2>
            <p className="mt-4 max-w-[46ch] text-body text-muted-foreground">
              Eleven of us, one room, about six projects a year. The opener plays once when the page loads.
            </p>
            <button
              type="button"
              onClick={() => setRun((n) => n + 1)}
              className="mt-6 inline-flex h-11 cursor-pointer items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Play the opener again
            </button>
          </div>
          <div className="relative h-56 overflow-hidden rounded-card sm:h-72 lg:h-full lg:min-h-80">
            <Dunes className="absolute inset-0 size-full" />
          </div>
        </div>
      </div>
    </LoadingCount>
  )
}
