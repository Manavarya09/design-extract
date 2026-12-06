import * as React from "react"

import { SilkFold, type SilkFoldProps } from "../silk-fold"

export default function Demo(props: SilkFoldProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) return <SilkFold {...rest} className="size-full" />
  return (
    <SilkFold {...rest} className="grid place-items-center px-6 py-20">
      <figure className="w-full max-w-xl rounded-card border border-border bg-[color-mix(in_oklab,var(--card)_90%,transparent)] p-8 shadow-[0_24px_80px_-24px_color-mix(in_oklab,var(--primary)_55%,transparent)] backdrop-blur-md sm:p-10">
        <div aria-hidden="true" className="h-1 w-12 rounded-full bg-[linear-gradient(90deg,var(--primary),var(--ring))]" />
        <blockquote className="mt-6 text-title font-pack-heading text-balance text-foreground">
          We stopped phoning people to fill cancelled slots. Harbor offers them to the waiting list and the diary
          closes up by itself.
        </blockquote>
        <figcaption className="mt-6 flex items-center gap-3 text-sm">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-medium text-primary-foreground"
          >
            MO
          </span>
          <span>
            <span className="block font-medium text-foreground">Maren Okafor</span>
            <span className="block text-muted-foreground">Practice manager, Quayside Physio</span>
          </span>
        </figcaption>
      </figure>
    </SilkFold>
  )
}
