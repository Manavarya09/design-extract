import * as React from "react"

import { RipplingImage, type RipplingImageProps } from "../rippling-image"

export default function Demo({ thumb, ...props }: RipplingImageProps & { thumb?: boolean }) {
  if (thumb) return <RipplingImage {...props} ghost className="h-screen w-full" />
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="w-full max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <p className="text-sm text-muted-foreground">Northlight, case study 07</p>
            <h2 className="mt-3 text-display font-pack-display tracking-display">Saltmarsh</h2>
          </div>
          <p className="max-w-[40ch] text-body text-muted-foreground">
            A short film for Tidewater Lodge, shot over four evenings on the estuary.
          </p>
        </div>
        <RipplingImage
          {...props}
          ghost
          className="mt-8 aspect-[4/3] w-full rounded-card border border-border sm:aspect-[16/8]"
        />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <p className="text-body text-muted-foreground">Move the pointer across the picture.</p>
          <a
            href="#watch-film"
            className="inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Watch the film
          </a>
        </div>
      </div>
    </div>
  )
}
