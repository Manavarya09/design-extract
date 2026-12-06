import * as React from "react"

import { IconMorph, type IconMorphProps } from "../icon-morph"
import { usePlay } from "../../preview/motion-host"
import { Stage } from "./_harbor"

const MENU = ["Diary", "Patients", "Waiting list", "Reminders"]
const ADD = ["New visit", "New patient", "Block out time"]

export default function Demo({ play, thumb, ...feel }: Partial<IconMorphProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  usePlay(play, () => setOpen((o) => !o))
  const plus = feel.icon === "plus"
  const rows = plus ? ADD : MENU
  return (
    <Stage thumb={thumb} title="A menu button" hint="Press the button. Press it again before the icon has finished turning." zoom={1.9} className={thumb ? "w-72" : undefined}>
      <div className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-center justify-between gap-3 p-3 pl-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Harbor</p>
            <p className="truncate text-sm text-muted-foreground">{plus ? "Thursday, 6 visits" : "Northside clinic"}</p>
          </div>
          <IconMorph {...feel} data-motion-trigger="" open={open} onOpenChange={setOpen} label={plus ? "Add to the diary" : "Menu"} aria-controls="harbor-menu" />
        </div>
        <div id="harbor-menu" className={thumb ? "hidden" : "min-h-44 border-t border-border p-2"}>
          {open ? (
            <ul>
              {rows.map((row) => (
                <li key={row}>
                  <button type="button" className="flex h-10 w-full cursor-pointer items-center rounded-button px-2 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                    {row}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2 py-2.5 text-sm text-muted-foreground">{plus ? "Nothing is being added." : "The menu is closed."}</p>
          )}
        </div>
      </div>
    </Stage>
  )
}
