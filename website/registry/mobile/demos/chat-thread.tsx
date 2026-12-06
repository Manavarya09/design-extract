import * as React from "react"

import { ChatThread, type ChatThreadMessage } from "../chat-thread"

const START: ChatThreadMessage[] = [
  { id: "a", day: "Yesterday", text: "Found the trail map.", time: "18:02" },
  { id: "b", mine: true, text: "Nice, bring it along.", time: "18:10" },
  { id: "1", day: "Today", text: "Are we still on for the ridge walk on Saturday?", time: "9:12" },
  { id: "2", mine: true, text: "Yes. I checked the forecast and it stays dry until four.", time: "9:20" },
  { id: "3", text: "Good. I can drive.", time: "9:21" },
  { id: "4", text: "Leaving at eight?", time: "9:21" },
  { id: "5", mine: true, text: "Eight works. I will bring coffee.", time: "9:38" },
]

const REPLIES = ["Perfect. See you at eight.", "Noted. I will pack the map too.", "Sounds good to me."]

export default function ChatThreadDemo() {
  const [messages, setMessages] = React.useState(START)
  const [receipt, setReceipt] = React.useState("Read 9:38")
  const [typing, setTyping] = React.useState(false)

  // What you send is added at once and marked delivered. A moment later Noor
  // reads it, types, and answers.
  const send = (text: string) => {
    const turn = messages.length
    setMessages((all) => [...all, { id: `mine-${turn}`, mine: true, text, time: "9:41" }])
    setReceipt("Delivered")
    setTimeout(() => {
      setReceipt("Read 9:41")
      setTyping(true)
    }, 700)
    setTimeout(() => {
      setTyping(false)
      setMessages((all) => [...all, { id: `reply-${turn}`, text: REPLIES[turn % REPLIES.length], time: "9:41" }])
    }, 2400)
  }

  return <ChatThread messages={messages} receipt={receipt} typing={typing} onSend={send} />
}
