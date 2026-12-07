import * as React from "react"

import { BoardingPass } from "../boarding-pass"

export default function BoardingPassDemo() {
  const [trip, setTrip] = React.useState("nw482")
  const [wallet, setWallet] = React.useState<string[]>([])
  // Each pass goes into the wallet on its own; Back empties it, so it can be tried again.
  return <BoardingPass trip={trip} onTripChange={setTrip} inWallet={wallet.includes(trip)} onAddToWallet={() => setWallet([...wallet, trip])} onBack={() => setWallet([])} />
}
