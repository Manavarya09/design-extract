import * as React from "react"

import { BoardingPass } from "../boarding-pass"

export default function BoardingPassDemo() {
  const [inWallet, setInWallet] = React.useState(false)
  // Back takes the pass out again, so the button can be tried twice.
  return <BoardingPass inWallet={inWallet} onAddToWallet={() => setInWallet(true)} onBack={() => setInWallet(false)} />
}
