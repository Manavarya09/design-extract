// designlang Website pack: logo row.
// Written for the pack; no third-party code. The names drift sideways as a
// marquee: the list is rendered twice and the track moves by one copy. With
// reduced motion, or marquee={false}, it is a plain wrapped row.

import * as React from "react"

import { cn } from "@/lib/utils"

export type LogoRowItem = {
  name: string
  /** An image URL. Without it the name is set as a wordmark. */
  src?: string
}

export type LogoRowProps = {
  statement?: string
  logos?: LogoRowItem[]
  marquee?: boolean
  /** Seconds for one pass. */
  duration?: number
  className?: string
}

const defaultLogos: LogoRowItem[] = [
  { name: "Northgate Dental" },
  { name: "Alder Physio" },
  { name: "Kestrel Vets" },
  { name: "Lumen Eye Care" },
  { name: "Brook Street GP" },
  { name: "Tidewater Clinic" },
  { name: "Fenwick Podiatry" },
]

// Plain marks and a lettering style for each stand-in wordmark, so the row
// reads as seven different companies until real logos arrive.
const marks = [
  <circle key="a" cx="8" cy="8" r="6" />,
  <path key="b" d="M2 14 8 2l6 12z" />,
  <rect key="c" x="2.5" y="2.5" width="11" height="11" rx="2.5" />,
  <path key="d" d="M8 2a6 6 0 1 0 6 6h-6z" />,
  <path key="e" d="M2 3h5v10H2zM9 3h5v10H9z" />,
  <path key="f" d="M8 1.5 14.5 8 8 14.5 1.5 8z" />,
  <path key="g" d="M2 8a6 6 0 0 1 12 0v6H2z" />,
]
const lettering = [
  "font-semibold tracking-tight",
  "font-light tracking-wide",
  "font-bold uppercase tracking-widest text-sm",
  "font-medium italic",
  "font-semibold tracking-tighter",
  "font-normal lowercase tracking-wide",
  "font-bold tracking-tight",
]

function Logos({ logos }: { logos: LogoRowItem[] }) {
  return (
    <>
      {logos.map((logo, index) => (
        <li
          key={logo.name}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg text-foreground"
        >
          {logo.src ? (
            <img src={logo.src} alt={logo.name} className="h-7 w-auto" />
          ) : (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="size-5 shrink-0 fill-current"
              >
                {marks[index % marks.length]}
              </svg>
              <span className={lettering[index % lettering.length]}>
                {logo.name}
              </span>
            </>
          )}
        </li>
      ))}
    </>
  )
}

export function LogoRow({
  statement = "1,200 clinics take their bookings through Harbor",
  logos = defaultLogos,
  marquee = true,
  duration = 36,
  className,
}: LogoRowProps) {
  const row = "flex items-center gap-x-14 gap-y-6"
  return (
    <section
      className={cn(
        "border-y border-border bg-background py-10 text-foreground",
        className
      )}
    >
      <p className="mx-auto max-w-6xl px-5 text-center text-sm text-muted-foreground sm:px-8">
        {statement}
      </p>
      {marquee ? (
        <div
          style={
            {
              "--marquee-duration": `${duration}s`,
              "--marquee-gap": "3.5rem",
            } as React.CSSProperties
          }
          className="group mx-auto mt-7 flex max-w-6xl gap-14 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)] motion-reduce:px-5 motion-reduce:[mask-image:none]"
        >
          <ul
            className={cn(
              row,
              "shrink-0 group-hover:[animation-play-state:paused] motion-safe:animate-pack-marquee motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center"
            )}
          >
            <Logos logos={logos} />
          </ul>
          <ul
            aria-hidden="true"
            className={cn(
              row,
              "shrink-0 group-hover:[animation-play-state:paused] motion-safe:animate-pack-marquee motion-reduce:hidden"
            )}
          >
            <Logos logos={logos} />
          </ul>
        </div>
      ) : (
        <ul
          className={cn(
            row,
            "mx-auto mt-7 max-w-6xl flex-wrap justify-center px-5 sm:px-8"
          )}
        >
          <Logos logos={logos} />
        </ul>
      )}
    </section>
  )
}
