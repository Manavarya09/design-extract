import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { photo } from "../../preview/photos"
import { ZoomThrough, type ZoomThroughProps } from "../zoom-through"

// The pictures in the cluster; the first is the middle one the camera goes
// through. They are scenery behind the headline, so they carry no alt text.
const pictures = ["sea-cliff", "fog-forest", "white-town", "dune", "mountain-lake", "snow-pines", "red-bridge", "waterfall", "leaves"]
const frame = (index: number) => (
  <img src={photo(pictures[index % pictures.length], index > 0)} alt="" className="absolute inset-0 size-full object-cover" decoding="async" draggable={false} />
)

// The section the camera arrives in: the first case study.
function CaseStudy({ big }: { big?: boolean }) {
  return (
    <div className="grid place-items-center px-6 py-12 text-center">
      <div className={big ? "rounded-card border border-border bg-card px-20 py-14" : "rounded-card border border-border bg-card px-8 py-9 sm:px-12"}>
        <p className={big ? "text-2xl text-muted-foreground" : "text-sm text-muted-foreground"}>Case study 07</p>
        <h3 className={big ? "mt-4 font-pack-display text-8xl tracking-display" : "mt-3 text-display font-pack-display tracking-display"}>Saltmarsh</h3>
        {big ? null : (
          <>
            <p className="mx-auto mt-4 max-w-[38ch] text-body text-foreground">
              A short film for Tidewater Lodge, shot over four evenings on the estuary.
            </p>
            <a
              href="#saltmarsh-study"
              className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Read the case study
            </a>
          </>
        )}
      </div>
    </div>
  )
}

export default function Demo({ thumb, ...props }: ZoomThroughProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <ScrollBox className="h-screen" label="Selected work; scroll to push in through the middle picture">
        <ZoomThrough {...props} renderFrame={frame} distance={Math.min(props.distance || 1.6, 1.25)}>
          <CaseStudy big />
        </ZoomThrough>
      </ScrollBox>
    )
  return (
    <ScrollBox className="h-[36rem]" label="Northlight, selected work; scroll to push in through the middle picture">
      <div className="px-6 pt-10 pb-8 text-center">
        <p className="font-pack-heading text-lg">Northlight</p>
        <p className="mx-auto mt-2 max-w-[46ch] text-body text-muted-foreground">Scroll this panel. The camera pushes in through the middle picture.</p>
      </div>
      <ZoomThrough {...props} renderFrame={frame}>
        <CaseStudy />
      </ZoomThrough>
      <div className="mx-auto max-w-3xl px-6 py-16">
        <h3 className="font-pack-heading text-title">Four evenings, one tide table</h3>
        <p className="mt-3 text-body text-muted-foreground">
          The lodge wanted a film that felt like the walk down to the water. We shot at dusk only, from the same three places, and let the light do the editing.
        </p>
      </div>
    </ScrollBox>
  )
}
