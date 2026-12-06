import * as React from "react"

import { Bone, SkeletonToContent, type SkeletonToContentProps } from "../skeleton-to-content"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const ROW = "flex items-center gap-3 py-3"

export default function Demo({ play, thumb, ...feel }: Partial<SkeletonToContentProps> & { play?: number; thumb?: boolean }) {
  const [loading, setLoading] = React.useState(false)
  const cancel = React.useRef<(() => void) | null>(null)
  const visits = VISITS.slice(0, 3)

  const show = () => {
    cancel.current?.()
    cancel.current = null
    setLoading(false)
  }
  const reload = () => {
    cancel.current?.()
    setLoading(true)
    cancel.current = after(1600, show)
  }
  React.useEffect(() => () => cancel.current?.(), [])
  usePlay(play, () => (loading ? show() : reload()))

  return (
    <Stage thumb={thumb} title="This morning's visits" hint="Press Reload. The placeholder is the size of the list, so nothing moves when the visits arrive.">
      <div className="rounded-card border border-border bg-card px-5 pt-4 pb-2 text-card-foreground">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div className="min-w-0">
            <p className="text-sm font-medium">Room 2 and Room 1</p>
            <p className="text-sm text-muted-foreground">{loading ? "Asking the diary" : "3 visits before noon"}</p>
          </div>
          <button type="button" data-motion-trigger="" className={BTN_QUIET} onClick={reload}>
            Reload
          </button>
        </div>
        <SkeletonToContent
          {...feel}
          loading={loading}
          loadingLabel="Loading this morning's visits"
          skeleton={
            <div className="divide-y divide-border">
              {visits.map((v, i) => (
                <div key={v.id} className={ROW}>
                  <Bone className="size-9 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1">
                    <Bone className={i === 1 ? "my-1 h-3 w-24" : "my-1 h-3 w-28"} />
                    <Bone className={i === 2 ? "my-1 h-3 w-36" : "my-1 h-3 w-40"} />
                  </div>
                  <Bone className="my-1 h-3 w-10" />
                </div>
              ))}
            </div>
          }
        >
          <ul className="divide-y divide-border">
            {visits.map((v) => (
              <li key={v.id} className={ROW}>
                <Initials>{v.initials}</Initials>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{v.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {v.what}, {v.room}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground tabular-nums">{v.time}</p>
              </li>
            ))}
          </ul>
        </SkeletonToContent>
      </div>
    </Stage>
  )
}
