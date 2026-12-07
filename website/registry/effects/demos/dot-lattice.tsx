import * as React from "react"

import { DotLattice, type DotLatticeProps } from "../dot-lattice"

export default function Demo({ thumb, ...props }: DotLatticeProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <DotLattice {...props} gap={30} size={5} drift={1.4} color="var(--primary)" activeColor="var(--ring)" className="grid min-h-screen place-items-center px-10 text-center">
        <h2 className="text-[5.5rem] leading-[1.02] font-pack-display tracking-display text-balance">
          A calmer front desk
        </h2>
      </DotLattice>
    )
  return (
    <DotLattice {...props} className="grid place-items-center px-6 py-20 text-center">
      <div className="max-w-xl">
        <h2 className="text-display font-pack-display tracking-display text-balance">
          A calmer front desk
        </h2>
        <p className="mx-auto mt-4 max-w-[40ch] text-body text-muted-foreground">
          Move the pointer across the dots.
        </p>
        <a
          href="#start"
          className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Start a trial
        </a>
      </div>
    </DotLattice>
  )
}
