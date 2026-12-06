import * as React from "react"

import { LightShafts, type LightShaftsProps } from "../light-shafts"

const links = ["Pricing", "Security", "Contact"]

export default function Demo({ thumb, ...props }: LightShaftsProps & { thumb?: boolean }) {
  if (thumb) return <LightShafts {...props} />
  return (
    <LightShafts {...props} className="grid items-end px-6 pt-20 pb-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-display font-pack-display tracking-display text-balance">
              Open tomorrow with a full diary
            </h2>
            <p className="mt-4 max-w-[44ch] text-body text-muted-foreground">
              Set Harbor up this afternoon. Your patients can book tonight.
            </p>
          </div>
          <a
            href="#start"
            className="inline-flex h-11 shrink-0 items-center self-start rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:self-auto"
          >
            Set up your clinic
          </a>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border pt-6 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Harbor</span>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map((link) => (
              <li key={link}>
                <a
                  href={`#${link.toLowerCase()}`}
                  className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {link}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </LightShafts>
  )
}
