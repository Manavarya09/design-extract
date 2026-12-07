import * as React from "react"

import { TripSummary } from "../trip-summary"

// The screen keeps the stars and the tip itself. The demo starts with four
// stars so the rating reads as a control that has been used.
export default function TripSummaryDemo() {
  const [rating, setRating] = React.useState(4)
  return <TripSummary initialRating={rating} onRate={setRating} />
}
