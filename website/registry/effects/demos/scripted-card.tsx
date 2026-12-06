// Written for this library by the designlang author; no third-party code.

import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { ScriptedCard, type ScriptedCardProps } from "../scripted-card"

const find = (
  <a
    href="#pools"
    className="inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
  >
    Find your nearest pool
  </a>
)

export default function Demo({ thumb, ...props }: ScriptedCardProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <ScrollBox className="h-screen" label="Fernhill Baths membership; scroll to move the card through its script">
        <ScriptedCard {...props} distance={Math.min(props.distance || 3, 1.6)} />
      </ScrollBox>
    )
  return (
    <ScrollBox className="h-[38rem]" label="Fernhill Baths membership; scroll to move the card through its script">
      <div className="px-6 pt-10 pb-8 text-center">
        <p className="font-pack-heading text-lg">Fernhill Baths</p>
        <p className="mx-auto mt-2 max-w-[46ch] text-body text-muted-foreground">Scroll this panel. The card moves aside, turns, then comes back and grows.</p>
      </div>
      <ScriptedCard {...props} action={find} />
      <div id="pools" className="mx-auto max-w-3xl px-6 py-16">
        <h3 className="font-pack-heading text-title">Six pools, one timetable</h3>
        <p className="mt-3 text-body text-muted-foreground">
          Lane swimming runs from six until nine every morning. Family sessions start at ten at the weekend, and the outdoor pool opens in May.
        </p>
      </div>
    </ScrollBox>
  )
}
