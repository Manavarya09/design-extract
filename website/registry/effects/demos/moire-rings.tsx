import * as React from "react"

import { MoireRings, type MoireRingsProps } from "../moire-rings"

export default function Demo(props: MoireRingsProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) return <MoireRings {...rest} className="size-full" />
  return (
    <MoireRings {...rest} className="grid place-items-center px-6 py-20">
      <section className="w-full max-w-2xl rounded-card border border-border bg-card p-7 shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_18%,transparent),0_30px_90px_-30px_color-mix(in_oklab,var(--primary)_70%,transparent)] sm:p-10">
        <h2 className="text-title font-pack-heading text-balance text-foreground">
          Get the Harbor notes each month
        </h2>
        <p className="mt-3 max-w-[48ch] text-body text-muted-foreground">
          One short email on running a clinic diary: fewer no-shows, shorter waiting lists. Move the pointer and
          one set of rings follows it.
        </p>
        <form className="mt-6 flex flex-col gap-3 sm:flex-row" action="#subscribe">
          <label className="sr-only" htmlFor="moire-rings-email">
            Work email
          </label>
          <input
            id="moire-rings-email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@clinic.example"
            className="h-11 min-w-0 flex-1 rounded-button border border-input bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Subscribe
          </button>
        </form>
        <p className="mt-3 text-sm text-muted-foreground">No more than one a month. Unsubscribe in one click.</p>
      </section>
    </MoireRings>
  )
}
