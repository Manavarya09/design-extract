import * as React from "react"

import { LogoSwap, type LogoSwapProps } from "../logo-swap"

// Invented clinics. Each mark is a small drawing and the name set in type.
const GLYPHS: [string, string, React.ReactNode][] = [
  ["Northgate", "Dental", <path key="a" d="M4 20V11a8 8 0 0 1 16 0v9M9 20v-8a3 3 0 0 1 6 0v8" />],
  ["Elm", "Physio", <path key="a" d="M12 21V10M12 21c-5 0-8-3.5-8-8 0-5 4-9 8-10 4 1 8 5 8 10 0 4.500-3 8-8 8ZM12 14l4-4M12 17l-3.500-3.500" />],
  ["Harrow", "Eye Clinic", <g key="a"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="3" /></g>],
  ["Quayside", "Vets", <path key="a" d="M2 9c2.500 0 2.500 2 5 2s2.500-2 5-2 2.500 2 5 2 2.500-2 5-2M2 15c2.500 0 2.500 2 5 2s2.500-2 5-2 2.500 2 5 2 2.500-2 5-2" />],
  ["Maple Row", "Practice", <path key="a" d="m12 3 9 9-9 9-9-9 9-9ZM7.500 7.500l9 9M16.500 7.500l-9 9" />],
  ["Tidewell", "Skin Clinic", <g key="a"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></g>],
  ["Birchfield", "Dental", <path key="a" d="M5 20V9M12 20V4M19 20v-8M3 20h18" />],
  ["Orchard", "Family Health", <g key="a"><circle cx="12" cy="14" r="7" /><path d="M12 7c0-2 1-3.500 3.500-4" /></g>],
  ["Stonebridge", "Physio", <path key="a" d="M2 8h20M4 8v11M20 8v11M4 19a8 8 0 0 1 16 0M12 8v3" />],
  ["Lantern", "Hearing", <g key="a"><rect x="7" y="7" width="10" height="12" rx="3" /><path d="M10 7V5a2 2 0 0 1 4 0v2M10 22h4M12 11v4" /></g>],
  ["Fernhill", "Clinic", <path key="a" d="m2 19 7-11 4 6 3-4 6 9H2ZM9 8V4" />],
  ["Kestrel", "Osteopathy", <path key="a" d="m3 8 9 5 9-5M3 13l9 5 9-5" />],
]

const LOGOS = GLYPHS.map(([name, kind, glyph]) => ({
  name: `${name} ${kind}`,
  mark: (
    <span className="flex max-w-full items-center gap-2.5">
      <svg viewBox="0 0 24 24" className="size-7 shrink-0 text-ring" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {glyph}
      </svg>
      <span className="grid min-w-0 text-left leading-none">
        <span className="truncate text-[0.95rem] font-semibold tracking-tight">{name}</span>
        <span className="mt-1 truncate text-[0.625rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">{kind}</span>
      </span>
    </span>
  ),
}))

export default function Demo(props: LogoSwapProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden">
        <div className="w-[32rem] scale-[1.5]">
          <LogoSwap {...rest} logos={LOGOS} columns={3} rows={3} interval={Math.min(rest.interval ?? 1.6, 1.1)} pauseOnHover={false} />
        </div>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <div className="w-full max-w-3xl min-w-0">
        <h2 className="text-title font-pack-display tracking-display text-balance">Used by clinics like these</h2>
        <p className="mx-auto mt-3 mb-9 max-w-[46ch] text-body text-muted-foreground">
          More than four hundred practices take their bookings through Harbor. Point at the grid to hold it still.
        </p>
        <LogoSwap {...rest} logos={LOGOS} label="Clinics that use Harbor" />
      </div>
    </div>
  )
}
