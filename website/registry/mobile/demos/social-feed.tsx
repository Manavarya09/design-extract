import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { SocialFeed } from "../social-feed"
import type { FeedPost, FeedStory } from "../social-feed"

const STORIES: FeedStory[] = [
  { id: "ines", name: "Ines Kaur" },
  { id: "theo", name: "Theo Marsh" },
  { id: "amara", name: "Amara Osei" },
  { id: "jun", name: "Jun Park", seen: true },
  { id: "lena", name: "Lena Ruiz", seen: true },
  { id: "omar", name: "Omar Haddad", seen: true },
]

const POSTS: FeedPost[] = [
  {
    id: "fjord",
    author: "Lena Ruiz",
    byline: "Geirangerfjord, Norway",
    time: "48m",
    media: { kind: "photo", image: photo("fjord"), label: photoAlt("fjord") },
    caption: "Four hours up for ten minutes of this. Worth every switchback.",
    likes: 1284,
    comments: 38,
    topComment: { name: "Omar Haddad", text: "Which trail did you take up? Saving this." },
  },
  {
    id: "run",
    author: "Theo Marsh",
    byline: "Coastal running club",
    time: "2h",
    media: { kind: "chart", title: "This week", value: "42.6", unit: "km", change: "+8.4 km on last week", points: [4, 7.5, 0, 9.2, 6.1, 3.8, 12], labels: ["M", "T", "W", "T", "F", "S", "S"] },
    caption: "Longest week since the spring. Sunday's loop round the headland did most of the work.",
    likes: 214,
    comments: 18,
    topComment: { name: "Amara Osei", text: "That Sunday split is unreal. Same route next week?" },
  },
  {
    id: "card",
    author: "Ines Kaur",
    byline: "Studio Fold",
    time: "5h",
    media: { kind: "quote", text: "Make the first version small enough to throw away.", source: "Pinned in our studio since 2019" },
    caption: "Starting the new brief tomorrow. Back to this card.",
    likes: 96,
    comments: 7,
    topComment: { name: "Jun Park", text: "Stealing this for our wall." },
  },
]

const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

export default function SocialFeedDemo() {
  const [liked, setLiked] = React.useState<string[]>(["run"])
  const [saved, setSaved] = React.useState<string[]>([])
  const [stories, setStories] = React.useState(STORIES)
  const [tab, setTab] = React.useState("home")
  const [unread, setUnread] = React.useState(true)
  return (
    <SocialFeed
      stories={stories}
      posts={POSTS}
      liked={liked}
      saved={saved}
      onLike={(id) => setLiked(flip(liked, id))}
      onSave={(id) => setSaved(flip(saved, id))}
      onOpenStory={(id) => setStories(stories.map((s) => (s.id === id ? { ...s, seen: true } : s)))}
      unread={unread}
      onNotifications={() => setUnread(false)}
      activeTab={tab}
      onTabPress={setTab}
    />
  )
}
