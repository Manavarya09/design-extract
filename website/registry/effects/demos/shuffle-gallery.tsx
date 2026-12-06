import * as React from "react"

import { ShuffleGallery, type ShuffleGalleryProps } from "../shuffle-gallery"

// The "photos" are drawn: a wash of the accent with a few cut-out shapes, one of them lit.
const paper = "color-mix(in oklab, var(--foreground) 90%, var(--primary))"
const lit = "var(--ring)"
const SCENES: Record<string, React.ReactNode> = {
  desk: (
    <>
      <circle cx="72" cy="26" r="11" fill={lit} />
      <path d="M72 37v22" stroke={paper} strokeWidth="2.5" />
      <rect x="8" y="58" width="84" height="46" rx="5" fill={paper} />
      <rect x="18" y="68" width="30" height="5" rx="2.5" fill={lit} opacity=".8" />
    </>
  ),
  chairs: (
    <>
      <rect x="10" y="52" width="22" height="30" rx="6" fill={paper} />
      <rect x="39" y="52" width="22" height="30" rx="6" fill={paper} />
      <rect x="68" y="52" width="22" height="30" rx="6" fill={lit} />
      <rect x="6" y="78" width="88" height="8" rx="4" fill={paper} />
      <path d="M14 86v14M86 86v14" stroke={paper} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  window: (
    <>
      <rect x="18" y="14" width="64" height="52" rx="5" fill={paper} opacity=".9" />
      <rect x="24" y="20" width="24" height="18" rx="2" fill={lit} />
      <rect x="52" y="20" width="24" height="18" rx="2" fill={lit} opacity=".55" />
      <rect x="24" y="42" width="24" height="18" rx="2" fill={lit} opacity=".35" />
      <rect x="52" y="42" width="24" height="18" rx="2" fill={lit} opacity=".7" />
      <rect x="0" y="84" width="100" height="16" fill={paper} opacity=".5" />
    </>
  ),
  arch: (
    <>
      <path d="M28 100V48a22 22 0 0 1 44 0v52z" fill={paper} />
      <circle cx="63" cy="72" r="2.5" fill={lit} />
      <rect x="0" y="92" width="100" height="8" fill={paper} opacity=".5" />
    </>
  ),
  plant: (
    <>
      <ellipse cx="38" cy="44" rx="9" ry="20" transform="rotate(-24 38 44)" fill={lit} />
      <ellipse cx="62" cy="44" rx="9" ry="20" transform="rotate(24 62 44)" fill={lit} opacity=".7" />
      <ellipse cx="50" cy="36" rx="8" ry="22" fill={lit} opacity=".85" />
      <path d="M34 66h32l-5 30H39z" fill={paper} />
    </>
  ),
  lamp: (
    <>
      <path d="M50 0v18" stroke={paper} strokeWidth="3" />
      <circle cx="50" cy="32" r="17" fill={paper} />
      <circle cx="50" cy="32" r="9" fill={lit} />
      <rect x="14" y="70" width="72" height="9" rx="4.5" fill={paper} />
      <path d="M24 79v21M76 79v21" stroke={paper} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  shelves: (
    <>
      <rect x="12" y="18" width="76" height="4" rx="2" fill={paper} />
      <rect x="12" y="48" width="76" height="4" rx="2" fill={paper} />
      <rect x="12" y="78" width="76" height="4" rx="2" fill={paper} />
      <rect x="20" y="30" width="10" height="18" rx="2" fill={lit} />
      <rect x="34" y="34" width="10" height="14" rx="2" fill={paper} opacity=".8" />
      <rect x="60" y="28" width="12" height="20" rx="2" fill={paper} opacity=".8" />
      <rect x="24" y="62" width="14" height="16" rx="2" fill={paper} opacity=".8" />
      <rect x="54" y="58" width="10" height="20" rx="2" fill={lit} opacity=".7" />
      <rect x="68" y="64" width="12" height="14" rx="2" fill={paper} opacity=".8" />
    </>
  ),
}

const ROOMS: [string, string, string, number, number, number][] = [
  // name, category, scene, ratio, angle of the wash, how deep the wash ends
  ["Reception", "Front of house", "desk", 1.25, 150, 55],
  ["Treatment room 1", "Treatment", "lamp", 1, 200, 25],
  ["Waiting area", "Front of house", "chairs", 0.8, 120, 40],
  ["Sterilisation", "Back rooms", "shelves", 1.35, 170, 15],
  ["Hygiene room", "Treatment", "window", 0.9, 220, 60],
  ["Entrance", "Front of house", "arch", 1.1, 135, 30],
  ["Dispensary", "Back rooms", "shelves", 0.85, 190, 70],
  ["Physio studio", "Treatment", "plant", 1.3, 160, 35],
  ["Staff room", "Back rooms", "chairs", 1, 210, 20],
  ["Children's corner", "Front of house", "plant", 0.95, 140, 65],
  ["Treatment room 2", "Treatment", "lamp", 1.2, 180, 45],
  ["Records", "Back rooms", "window", 0.8, 125, 10],
]

function tiles(big: boolean) {
  return ROOMS.map(([name, category, scene, ratio, angle, second]) => ({
    id: name,
    category,
    ratio,
    content: (
      <figure className="relative size-full overflow-hidden rounded-card border border-input bg-card shadow-[0_18px_40px_-24px_color-mix(in_oklab,var(--primary)_80%,transparent)]">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `linear-gradient(${angle}deg, color-mix(in oklab, var(--primary) 88%, var(--background)), color-mix(in oklab, var(--primary) ${Math.round(20 + second * 0.45)}%, var(--background)))`,
          }}
        />
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
          {SCENES[scene]}
        </svg>
        <figcaption className={big ? "absolute bottom-2.5 left-2.5 rounded-button bg-background px-3 py-1.5 text-base font-medium text-foreground" : "absolute bottom-2 left-2 rounded-button bg-background px-2 py-1 text-xs font-medium text-foreground"}>
          {name}
        </figcaption>
      </figure>
    ),
  }))
}

export default function Demo({ thumb, ...props }: ShuffleGalleryProps & { thumb?: boolean }) {
  const items = React.useMemo(() => tiles(Boolean(thumb)), [thumb])
  if (thumb) {
    return (
      <div className="grid h-[630px] content-center overflow-hidden px-7">
        <ShuffleGallery {...props} items={items.slice(0, 8)} autoplay controls={false} columns={4} gap={14} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-4xl min-w-0">
        <h2 className="text-title font-pack-heading text-balance">Look round the Harbor demo clinic</h2>
        <p className="mt-3 max-w-[52ch] text-body text-muted-foreground">
          Twelve rooms, each with its own calendar. Pick an area or press Shuffle and watch the tiles find their places.
        </p>
        <ShuffleGallery filterLabel="Show rooms in" {...props} items={items} className="mt-8" />
      </div>
    </div>
  )
}
