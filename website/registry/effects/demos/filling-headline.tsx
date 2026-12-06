import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { FillingHeadline, type FillingHeadlineProps } from "../filling-headline"

export default function Demo(props: FillingHeadlineProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props

  if (thumb) {
    return (
      <div className="grid h-screen place-items-center overflow-hidden px-10">
        <FillingHeadline {...rest} autoplay align="centre" size={168} slide={Math.min(rest.slide ?? 60, 70)} />
      </div>
    )
  }

  return (
    <ScrollBox className="h-[36rem]" label="The studio's approach; scroll to fill the headline">
      <div className="mx-auto max-w-5xl px-6 pt-14 pb-24 sm:px-10">
        <p className="text-sm text-muted-foreground">Fenwick Lowe, design studio</p>
        <p className="mt-3 max-w-[22ch] font-pack-heading text-title text-balance">
          Eleven people in one room in Bristol
        </p>
        <p className="mt-4 max-w-[46ch] text-body text-muted-foreground">
          Scroll this panel. The headline below fills as it passes through the middle.
        </p>

        <div className="mt-40 mb-40">
          <p className="mb-6 text-sm text-muted-foreground">How we work</p>
          <FillingHeadline {...rest} />
        </div>

        <div className="grid gap-8 sm:grid-cols-3">
          {[
            ["Slow work", "Six projects a year, so each one gets a full team for its whole length."],
            ["Sharp ideas", "One idea per project, tested on real people before anything is drawn up."],
            ["Long view", "We write the guidelines last, after a year of the work being used."],
          ].map(([title, body]) => (
            <div key={title} className="border-t border-border pt-4">
              <h3 className="font-pack-heading text-lg">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
        <a
          href="#studio"
          className="mt-10 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Meet the studio
        </a>
      </div>
    </ScrollBox>
  )
}
