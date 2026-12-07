import * as React from "react"

import { SeaFloor, type SeaFloorProps } from "../sea-floor"

const link = "rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const COLUMNS = [
  { title: "Product", links: ["Online booking", "Reminders", "Waiting list"] },
  { title: "Clinics", links: ["Dental", "Physiotherapy", "General practice"] },
  { title: "Company", links: ["About", "Security", "Contact"] },
]

export default function Demo({ thumb, ...props }: SeaFloorProps & { thumb?: boolean }) {
  if (thumb) return <SeaFloor {...props} className="h-[630px]" />
  return (
    <SeaFloor {...props} className="grid px-6 pb-56 pt-14">
      <footer className="mx-auto grid w-full max-w-4xl content-start gap-10 sm:grid-cols-[1.3fr_repeat(3,1fr)]">
        <div>
          <p className="text-title font-pack-heading">Harbor</p>
          <p className="mt-3 max-w-[30ch] text-sm text-muted-foreground">
            Online booking, reminders and a waiting list for clinics. Move the pointer across the water.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="text-sm font-medium">{column.title}</p>
            <ul className="mt-3 grid gap-2">
              {column.links.map((name) => (
                <li key={name}>
                  <a href="#footer" className={link}>
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </footer>
    </SeaFloor>
  )
}
