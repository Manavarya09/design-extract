import * as React from "react"

import { CardCarousel, type CardCarouselProps } from "../card-carousel"

export default function Demo(props: CardCarouselProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center">
        <CardCarousel {...rest} controls={false} cardWidth={240} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center py-12 text-center">
      <div className="w-full">
        <div className="px-6">
          <h2 className="text-title font-pack-heading">Every slot this afternoon</h2>
          <p className="mx-auto mt-3 max-w-[44ch] text-body text-muted-foreground">
            Harbor lays out the open times. Drag the ring to turn it, flick it, or use the two buttons.
          </p>
        </div>
        <CardCarousel {...rest} className="mt-2" />
      </div>
    </div>
  )
}
