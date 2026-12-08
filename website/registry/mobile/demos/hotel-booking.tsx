import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { HotelBooking } from "../hotel-booking"

export default function HotelBookingDemo() {
  const [reserved, setReserved] = React.useState(false)
  return (
    <HotelBooking
      image={photo("white-town")}
      imageLabel={photoAlt("white-town")}
      reserved={reserved}
      onReserve={() => setReserved(true)}
      onDatesChange={() => setReserved(false)}
      onGuestsChange={() => setReserved(false)}
      onRoomChange={() => setReserved(false)}
    />
  )
}
