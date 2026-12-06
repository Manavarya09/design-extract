import * as React from "react"

import { PullToRefresh, type PullToRefreshProps } from "../pull-to-refresh"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const FETCH_MS = 1300

export default function Demo({ play, thumb, ...feel }: Partial<PullToRefreshProps> & { play?: number; thumb?: boolean }) {
  const [refreshing, setRefreshing] = React.useState(false)
  const [fresh, setFresh] = React.useState(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // The pull and the button both come here.
  const refresh = () => {
    stop.current?.()
    setRefreshing(true)
    stop.current = after(FETCH_MS, () => {
      setRefreshing(false)
      setFresh((f) => !f)
    })
  }
  // Play refreshes; a second Play while it waits gives up and lets the list back.
  usePlay(play, () => {
    if (!refreshing) return refresh()
    stop.current?.()
    setRefreshing(false)
  })
  const rows = thumb ? VISITS.slice(0, 3) : VISITS.slice(0, 4)
  return (
    <Stage thumb={thumb} title="The waiting room, now" hint="Drag the list down from its top and let go past the mark, or press Refresh: both do the same thing." zoom={1.4}>
      <div className="overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="relative z-10 flex items-center justify-between gap-4 border-b border-border bg-card px-4 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Waiting room</p>
            <p role="status" className="truncate text-sm text-muted-foreground">{refreshing ? "Checking for arrivals" : fresh ? "Updated just now" : "Updated 4 minutes ago"}</p>
          </div>
          <button type="button" data-motion-trigger="" className={BTN_QUIET + " h-9 shrink-0 px-3"} onClick={refresh}>
            Refresh
          </button>
        </div>
        <PullToRefresh {...feel} refreshing={refreshing} onRefresh={refresh} label="Waiting room" className={thumb ? "h-52" : "h-64"}>
          <ul className="min-h-full divide-y divide-border bg-card px-4">
            {rows.map((v, i) => (
              <li key={v.id} className="flex items-center gap-3 py-3">
                <Initials>{v.initials}</Initials>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium">{v.name}</p>
                  <p className="truncate text-muted-foreground">{v.what}, {v.room}</p>
                </div>
                <p className="shrink-0 text-sm text-muted-foreground tabular-nums">{i === 0 && fresh ? "Arrived" : v.time}</p>
              </li>
            ))}
          </ul>
        </PullToRefresh>
      </div>
    </Stage>
  )
}
