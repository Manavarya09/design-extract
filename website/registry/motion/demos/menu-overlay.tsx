import * as React from "react"

import { MenuOverlay, type MenuOverlayProps } from "../menu-overlay"
import { usePlay } from "../../preview/motion-host"
import { Picture, Scene } from "./_house"

const ITEMS = [
  { label: "Shop", href: "#shop", note: "40 pieces" },
  { label: "Journal", href: "#journal", note: "No. 08" },
  { label: "Stockists", href: "#stockists", note: "Bergen, Oslo" },
  { label: "About", href: "#about" },
]

export default function Demo({ play, thumb, ...feel }: Partial<MenuOverlayProps> & { play?: number; thumb?: boolean }) {
  const id = React.useId()
  const [open, setOpen] = React.useState(false)
  usePlay(play, () => setOpen((o) => !o))
  return (
    <Scene thumb={thumb}>
      <div className="relative isolate h-[30rem] overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <div className="flex h-full flex-col p-8">
          <p className="pt-1 text-sm font-medium">Halden</p>
          <div className="mt-auto grid grid-cols-[1fr_11rem] items-end gap-6">
            <div>
              <h2 className="font-pack-display text-[2.6rem] leading-[1.05] tracking-display">Goods for slow mornings</h2>
              <p className="mt-3 text-sm text-muted-foreground">Open the menu. Press the button again, or Escape, while it is still coming down.</p>
            </div>
            <div className="aspect-[4/5] overflow-hidden rounded-card bg-muted">
              <Picture name="latte" small />
            </div>
          </div>
        </div>
        <MenuOverlay {...feel} id={id} open={open} onOpenChange={setOpen} items={ITEMS} label="Halden" footer="Free delivery in Norway over EUR 80" />
        {/* Above the sheet, so it is the way in and the way out, and focus never has to move. */}
        <button
          type="button"
          data-motion-trigger=""
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="absolute top-6 right-6 z-10 inline-flex h-10 cursor-pointer items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
    </Scene>
  )
}
Demo.cycle = 3200
