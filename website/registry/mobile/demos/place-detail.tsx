import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { PlaceDetail } from "../place-detail"

// Each picture is under 200 points wide, so the strip takes the small copies.
const PHOTOS = ["latte", "coffee-beans", "coffee-cup", "strawberries"].map((name) => ({
  image: photo(name, true),
  label: photoAlt(name),
}))

export default function PlaceDetailDemo() {
  return <PlaceDetail photos={PHOTOS} />
}
