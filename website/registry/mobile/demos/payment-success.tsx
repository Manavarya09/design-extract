import * as React from "react"

import { PaymentSuccess } from "../payment-success"

export default function PaymentSuccessDemo() {
  const [notice, setNotice] = React.useState<string | undefined>()
  return (
    <PaymentSuccess
      notice={notice}
      onShare={() => setNotice("Receipt MF-20418-7731 is ready to share.")}
      onDone={() => setNotice(undefined)}
    />
  )
}
