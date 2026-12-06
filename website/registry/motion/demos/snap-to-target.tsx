import * as React from "react"

import { SnapToTarget, type SnapToTargetProps } from "../snap-to-target"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const ROOMS = ["Waiting room", "Room 1", "Room 2", "Room 3"]

export default function Demo({ play, thumb, ...feel }: Partial<SnapToTargetProps> & { play?: number; thumb?: boolean }) {
  const [room, setRoom] = React.useState(0)
  // Play sends the visit to the far corner, then home again.
  usePlay(play, () => setRoom((r) => (r === 0 ? ROOMS.length - 1 : 0)))
  const visit = VISITS[0]
  return (
    <Stage thumb={thumb} title="Which room?" hint="Throw Ada's visit toward a room and let go early: it lands in the slot the throw was heading for. The arrow keys work too." zoom={1.4}>
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-border pb-3">
          <p className="text-sm font-medium">{visit.name}, {visit.time}</p>
          <p role="status" className="text-sm text-muted-foreground">{room ? `In ${ROOMS[room]}` : "Waiting"}</p>
        </div>
        <div data-motion-trigger="">
          <SnapToTarget {...feel} slots={ROOMS} value={room} onValueChange={setRoom} label={`Where ${visit.name} is`}>
            <div className="flex h-14 items-center gap-2.5 rounded-button bg-primary pr-3 pl-2 text-primary-foreground shadow-md">
              <Initials className="size-8">{visit.initials}</Initials>
              <div className="min-w-0 text-sm leading-tight">
                <p className="truncate font-medium">{visit.name.split(" ")[0]}</p>
                <p className="truncate">{visit.what}</p>
              </div>
            </div>
          </SnapToTarget>
        </div>
      </div>
    </Stage>
  )
}
