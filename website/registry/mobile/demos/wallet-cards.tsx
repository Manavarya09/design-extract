import * as React from "react"

import { WalletCards } from "../wallet-cards"

// The screen keeps which card is in front and which are frozen; the demo
// starts with the virtual card already frozen to show the badge.
export default function WalletCardsDemo() {
  return <WalletCards initialFrozen={["online"]} />
}
