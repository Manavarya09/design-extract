import * as React from "react"

import { Inbox, type InboxMessage } from "../inbox"

const START: InboxMessage[] = [
  { id: "1", sender: "Amara Osei", subject: "Lease renewal, signed copy", preview: "Hi, the signed copy is attached. Could you confirm the start date before Friday?", time: "9:41", unread: true, flagged: true },
  { id: "2", sender: "Fernhill Studio", subject: "Your proofs are ready", preview: "All 24 photographs from the session are ready to review in your gallery.", time: "8:15", unread: true },
  { id: "3", sender: "Jonas Weber", subject: "Thursday dinner", preview: "Table for six at half past seven. Lena is bringing the cake, so skip dessert.", time: "Yesterday", unread: true },
  { id: "4", sender: "Kestrel Air", subject: "Check in opens tomorrow", preview: "Flight KA 218 to Lisbon leaves on Saturday at 07:20. Seats can be chosen now.", time: "Yesterday", flagged: true },
  { id: "5", sender: "Mei Tanaka", subject: "Notes from the planning call", preview: "Three things we agreed on, and one we did not. I have put dates on each.", time: "Mon" },
  { id: "6", sender: "Larch Street Library", subject: "Two books are due soon", preview: "The Salt Road and Small Weather are due back on 14 December.", time: "Mon" },
  { id: "7", sender: "Rafael Duarte", subject: "Invoice 1042", preview: "Thanks for the quick turnaround. The invoice for November is attached.", time: "Sun" },
  { id: "8", sender: "Orchard Energy", subject: "Your December statement", preview: "Your statement is ready. This month you used 12% less than last month.", time: "Sat" },
]

export default function InboxDemo() {
  const [messages, setMessages] = React.useState(START)
  const change = (id: string, patch: Partial<InboxMessage>) => setMessages(messages.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  return (
    <Inbox
      messages={messages}
      // Opening a message marks it as read.
      onOpenMessage={(id) => change(id, { unread: false })}
      onFlagMessage={(id, flagged) => change(id, { flagged })}
    />
  )
}
