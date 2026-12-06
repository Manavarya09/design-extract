import * as React from "react"

import { ChatList, type ChatListConversation } from "../chat-list"

const START: ChatListConversation[] = [
  { id: "c1", name: "Noor Halvorsen", preview: "Eight works. I will bring coffee.", time: "9:38", pinned: true, active: true },
  { id: "c2", name: "Flat on Alder Street", preview: "Teo: the plumber is coming on Friday", time: "9:02", unread: 3, pinned: true },
  { id: "c3", name: "Ines Okafor", preview: "Did you see the photos from the lake?", time: "8:47", unread: 1, active: true },
  { id: "c4", name: "Sam Lindqvist", preview: "You: sending the invoice this afternoon", time: "Yesterday" },
  { id: "c5", name: "Book club", preview: "Priya: chapter nine was the best one yet", time: "Yesterday", unread: 12 },
  { id: "c6", name: "Jonah Reyes", preview: "Thanks again for the lift", time: "Mon" },
  { id: "c7", name: "Priya Anand", preview: "You: see you at the market", time: "Sun" },
]

export default function ChatListDemo() {
  const [conversations, setConversations] = React.useState(START)
  return (
    <ChatList
      conversations={conversations}
      // Opening a conversation reads it: the badge goes.
      onOpenConversation={(id) => setConversations((all) => all.map((item) => (item.id === id ? { ...item, unread: 0 } : item)))}
      // A new message starts a draft with Teo, once.
      onNewMessage={() =>
        setConversations((all) =>
          all.some((item) => item.id === "new") ? all : [{ id: "new", name: "Teo Marchetti", preview: "Draft: no message yet", time: "Now", active: true }, ...all],
        )
      }
    />
  )
}
