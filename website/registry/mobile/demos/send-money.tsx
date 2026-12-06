import * as React from "react"

import { SendMoney } from "../send-money"

export default function SendMoneyDemo() {
  const [busy, setBusy] = React.useState(false)
  const [balance, setBalance] = React.useState(1240.5)
  return (
    <SendMoney
      balance={balance}
      busy={busy}
      defaultRecipientId="tomas"
      onClose={() => {}}
      onSend={({ amount }) => {
        setBusy(true)
        setTimeout(() => {
          setBusy(false)
          setBalance((now) => Math.round((now - amount) * 100) / 100)
        }, 900)
      }}
    />
  )
}
