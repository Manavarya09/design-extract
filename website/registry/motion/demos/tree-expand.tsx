import * as React from "react"

import { TreeExpand, type TreeExpandProps, type TreeNode } from "../tree-expand"
import { usePlay } from "../../preview/motion-host"
import { Stage, VISITS } from "./_harbor"

const ROOMS: TreeNode[] = ["Room 1", "Room 2", "Room 3"].map((room) => {
  const visits = VISITS.filter((v) => v.room === room)
  return {
    id: room,
    label: room,
    detail: `${visits.length} visits`,
    children: visits.map((v) => ({ id: v.id, label: `${v.name}, ${v.what.toLowerCase()}`, detail: v.time })),
  }
})

export default function Demo({ play, thumb, ...feel }: Partial<TreeExpandProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState<string[]>(["Room 2"])
  // Play opens Room 1, above the open Room 2, then closes it.
  usePlay(play, () => setOpen((ids) => (ids.includes("Room 1") ? ids.filter((id) => id !== "Room 1") : [...ids, "Room 1"])))
  return (
    <Stage thumb={thumb} title="Rooms today" hint="Open a room with the pointer and its visits slide out from under it. Open one with the arrow keys and it is simply open." zoom={1.4}>
      <div data-motion-trigger="">
        {/* The panel keeps its height, so only the rows move. */}
        <TreeExpand {...feel} nodes={ROOMS} expanded={open} onExpandedChange={setOpen} label="Rooms and their visits today" className="min-h-[23.25rem] rounded-card border border-border bg-card p-1.5 text-card-foreground" />
      </div>
    </Stage>
  )
}
