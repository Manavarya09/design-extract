import * as React from "react"

import { RollingMenu, type RollingMenuProps } from "../rolling-menu"

const mix = (a: string, share: number, b = "transparent") => `color-mix(in oklab, ${a} ${share}%, ${b})`

// The picture on the studio's home page: two arches under a small sun.
function Arches({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden rounded-card border border-border ${className || ""}`}
      style={{ background: `radial-gradient(circle at 24% 12%, ${mix("var(--ring)", 42)}, transparent 58%), linear-gradient(160deg, ${mix("var(--primary)", 34, "var(--card)")}, ${mix("var(--primary)", 8, "var(--background)")})` }}
    >
      <div
        className="absolute bottom-0 left-[16%] h-[74%] w-[40%] rounded-t-full"
        style={{ background: `linear-gradient(to bottom, var(--primary), ${mix("var(--primary)", 40, "var(--background)")})`, boxShadow: `0 0 70px ${mix("var(--primary)", 60)}` }}
      />
      <div className="absolute bottom-0 left-[50%] h-[46%] w-[28%] rounded-t-full" style={{ background: `linear-gradient(to bottom, var(--ring), ${mix("var(--ring)", 30, "var(--background)")})` }} />
      <div className="absolute top-[14%] right-[14%] aspect-square w-[12%] rounded-full" style={{ background: mix("var(--ring)", 85, "var(--card)") }} />
    </div>
  )
}

export default function Demo({ thumb, ...props }: RollingMenuProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <RollingMenu {...props} autoPlay className="grid h-screen">
        <div className="grid h-full grid-cols-[1.1fr_1fr] items-end gap-8 p-10">
          <div>
            <p className="absolute top-8 left-10 font-pack-heading text-3xl">Northlight</p>
            <p className="font-pack-display text-7xl leading-[0.98] tracking-display">Film and identity</p>
          </div>
          <Arches className="h-[26rem]" />
        </div>
      </RollingMenu>
    )
  return (
    <RollingMenu {...props} autoPlay className="grid min-h-[36rem]">
      <div className="grid h-full content-between gap-10 px-6 py-6 sm:px-10 sm:py-8">
        <p className="font-pack-heading text-lg leading-[2.75rem]">Northlight</p>
        <div className="grid items-end gap-8 sm:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="max-w-[14ch] text-display font-pack-display tracking-display text-balance">A small studio for film and identity</h2>
            <p className="mt-5 max-w-[42ch] text-body text-muted-foreground">
              Open the menu, then point at a link or move through them with Tab. Escape closes it.
            </p>
          </div>
          <Arches className="h-40 sm:h-[22rem]" />
        </div>
      </div>
    </RollingMenu>
  )
}
