import * as React from "react"

import { Checkout } from "../checkout"

export default function CheckoutDemo() {
  const [busy, setBusy] = React.useState(false)
  return (
    <Checkout
      busy={busy}
      defaultSpeedId="express"
      onBack={() => {}}
      onChangeAddress={() => {}}
      onAddCard={() => {}}
      onPay={() => {
        setBusy(true)
        setTimeout(() => setBusy(false), 1400)
      }}
    />
  )
}
