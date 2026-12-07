import * as React from "react"

import { FieldLines, type FieldLinesProps } from "../field-lines"

const links = ["Pricing", "Security", "Contact"]

export default function Demo(props: FieldLinesProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    // The card is shown at half size, so the strokes are drawn a little larger.
    return (
      <FieldLines
        {...rest}
        streak={(rest.streak ?? 34) * 1.4}
        fineness={Math.max(0, (rest.fineness ?? 0.6) - 0.3)}
        calm={0}
        className="size-full"
      />
    )
  }
  return (
    <FieldLines {...rest} calm={0} className="grid items-end px-6 pt-24 pb-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex flex-col gap-6 rounded-card border border-border bg-card p-6 sm:p-9 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-title font-pack-display tracking-display text-balance">
              Pull tomorrow's diary into shape
            </h2>
            <p className="mt-3 max-w-[46ch] text-body text-muted-foreground">
              Set Harbor up this afternoon and patients can book tonight. Move the pointer and a pole follows it.
            </p>
          </div>
          <a
            href="#start"
            className="inline-flex h-11 shrink-0 items-center self-start rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:self-auto"
          >
            Set up your clinic
          </a>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-card border border-border bg-card px-6 py-4 text-sm text-muted-foreground">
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
    </FieldLines>
  )
}
