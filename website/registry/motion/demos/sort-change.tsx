import * as React from "react"

import { cn } from "@/lib/utils"

import { SortChange, type SortChangeProps } from "../sort-change"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS, type Visit } from "./_harbor"

type Key = "time" | "name" | "room"
const KEYS: { key: Key; label: string; up: string; down: string }[] = [
  { key: "time", label: "Time", up: "earliest first", down: "latest first" },
  { key: "name", label: "Name", up: "A to Z", down: "Z to A" },
  { key: "room", label: "Room", up: "lowest first", down: "highest first" },
]
const value = (v: Visit, key: Key) => (key === "time" ? v.time : key === "name" ? v.name : `${v.room} ${v.time}`)

export default function Demo({ play, thumb, ...feel }: Partial<SortChangeProps> & { play?: number; thumb?: boolean }) {
  const [sort, setSort] = React.useState<{ key: Key; down: boolean }>({ key: "time", down: false })
  usePlay(play, () => setSort((s) => (s.key === "time" && !s.down ? { key: "name", down: false } : { key: "time", down: false })))
  const visits = VISITS.slice(0, thumb ? 4 : 5)
  const sorted = [...visits].sort((a, b) => value(a, sort.key).localeCompare(value(b, sort.key)) * (sort.down ? -1 : 1))
  const now = KEYS.find((k) => k.key === sort.key)!
  const items = sorted.map((v) => ({
    id: v.id,
    content: (
      // Tomas is the one to watch: by time he is second, by name he is last.
      <div {...(v.id === "tb" ? { "data-motion-track": "" } : null)} className="flex items-center gap-3 rounded-card border border-border bg-card px-3.5 py-2.5 text-card-foreground">
        <Initials>{v.initials}</Initials>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{v.name}</p>
          <p className="truncate text-sm text-muted-foreground">{v.what}</p>
        </div>
        <p className="text-sm text-muted-foreground">{v.room}</p>
        <p className="w-11 text-right text-sm tabular-nums">{v.time}</p>
      </div>
    ),
  }))
  return (
    <Stage thumb={thumb} title="This morning" hint="Sort by name or room. Press the same one again to turn the order round, even while the rows are moving." zoom={1.4}>
      <div className={thumb ? "min-h-[20rem]" : "min-h-[26rem]"}>
        <div className="mb-3 flex min-h-9 flex-wrap items-center gap-x-3 gap-y-2">
          <p id="sort-change-by" className="text-sm text-muted-foreground">
            Sort by
          </p>
          <div role="group" aria-labelledby="sort-change-by" data-motion-trigger="" className="flex gap-1.5">
            {KEYS.map((k) => {
              const on = k.key === sort.key
              return (
                <button
                  key={k.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSort((s) => ({ key: k.key, down: s.key === k.key ? !s.down : false }))}
                  className={cn(
                    "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-button border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    on ? "border-transparent bg-secondary text-secondary-foreground" : "border-input bg-background text-foreground"
                  )}
                >
                  {k.label}
                  {on ? (
                    <>
                      <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 transition-[rotate] duration-200 ease-out motion-reduce:transition-none", sort.down && "rotate-180")}>
                        <path d="M8 12.5v-9M4.5 7L8 3.5 11.5 7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span className="sr-only">, {sort.down ? k.down : k.up}</span>
                    </>
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
        <SortChange {...feel} items={items} label="Visits this morning" />
        <p role="status" className="sr-only">
          Sorted by {now.label.toLowerCase()}, {sort.down ? now.down : now.up}
        </p>
      </div>
    </Stage>
  )
}
