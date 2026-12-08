// designlang mobile: Social feed.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons and the drawn chart.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Icon, Path, Svg } from "./lib/icons"
import type { IconName } from "./lib/icons"

export type FeedStory = {
  id: string
  name: string
  /** Shown in the round mark. Made from the name when left out. */
  initials?: string
  seen?: boolean
}

export type FeedMedia =
  | { kind: "photo"; image: string; label: string }
  /** A drawn line chart: a title, the figure set large, and the points (any scale). */
  | { kind: "chart"; title: string; value: string; unit?: string; change?: string; points: number[]; labels?: string[] }
  | { kind: "quote"; text: string; source: string }

export type FeedComment = { name: string; text: string }

export type FeedPost = {
  id: string
  author: string
  initials?: string
  /** Under the name, such as a place or a job. */
  byline?: string
  time: string
  media: FeedMedia
  caption?: string
  likes: number
  comments: number
  /** The comment shown under the post. */
  topComment?: FeedComment
}

export type FeedTab = { id: string; label: string; icon: IconName }

export type SocialFeedProps = {
  title?: string
  stories?: FeedStory[]
  /** Your own story, first in the row with a plus. */
  you?: { name: string; initials?: string }
  posts?: FeedPost[]
  /** Ids of the posts you like. */
  liked?: string[]
  /** Ids of the posts you saved. */
  saved?: string[]
  onLike?: (id: string) => void
  onSave?: (id: string) => void
  onComment?: (id: string) => void
  onShare?: (id: string) => void
  onMore?: (id: string) => void
  onOpenStory?: (id: string) => void
  onAddStory?: () => void
  /** A dot on the bell when there is something new. */
  unread?: boolean
  onNotifications?: () => void
  onMessages?: () => void
  tabs?: FeedTab[]
  activeTab?: string
  onTabPress?: (id: string) => void
  onCreate?: () => void
}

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
    id: "p1",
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
    id: "p2",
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

const TABS: FeedTab[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "search", label: "Explore", icon: "compass" },
  { id: "create", label: "Post", icon: "plus" },
  { id: "activity", label: "Activity", icon: "heart" },
  { id: "me", label: "You", icon: "user" },
]

const initialsOf = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("")
const count = (n: number) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))

// Three avatar colours, each a readable pair, picked from the name.
const SHADES = [
  ["bg-secondary", "text-secondary-foreground"],
  ["bg-accent", "text-accent-foreground"],
  ["bg-muted", "text-foreground"],
] as const
const shade = (name: string) => SHADES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % SHADES.length]

function Avatar({ name, initials, size = "size-10", text = "text-[13px]" }: { name: string; initials?: string; size?: string; text?: string }) {
  const [bg, fg] = shade(name)
  return (
    <View className={`${size} items-center justify-center rounded-full ${bg}`}>
      <Text className={`${text} font-bold ${fg}`}>{initials ?? initialsOf(name)}</Text>
    </View>
  )
}

function Chart({ media }: { media: Extract<FeedMedia, { kind: "chart" }> }) {
  const pts = media.points
  const max = Math.max(...pts, 1)
  const w = 300
  const h = 110
  const xy = pts.map((p, i) => [(i / Math.max(pts.length - 1, 1)) * w, h - 8 - (p / max) * (h - 20)] as const)
  // A smooth line through the points.
  const line = xy.map(([x, y], i) => {
    if (i === 0) return `M${x} ${y}`
    const [px, py] = xy[i - 1]
    const cx = (px + x) / 2
    return `C${cx} ${py} ${cx} ${y} ${x} ${y}`
  }).join("")
  const area = `${line}L${w} ${h}L0 ${h}z`
  const best = pts.indexOf(max)
  return (
    <View accessibilityRole="image" accessibilityLabel={`${media.title}: ${media.value} ${media.unit ?? ""}. ${media.change ?? ""}`} className="rounded-3xl border border-border bg-card p-5">
      <View className="flex-row items-center justify-between">
        <Text className="text-[11px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">{media.title}</Text>
        <View className="flex-row items-center gap-1 rounded-full bg-muted px-2 py-0.5">
          <Icon name="flame" className="size-3.5 text-primary" />
          <Text className="text-[11px] font-semibold text-foreground">Personal best</Text>
        </View>
      </View>
      <View className="mt-2 flex-row items-end gap-1.5">
        <Text className="text-[56px] font-bold leading-[60px] tracking-tighter text-card-foreground">{media.value}</Text>
        {media.unit ? <Text className="pb-2 text-xl font-semibold text-muted-foreground">{media.unit}</Text> : null}
      </View>
      {media.change ? <Text className="text-[13px] font-medium text-card-foreground">{media.change}</Text> : null}
      <View className="mt-4 h-[110px]">
        <Svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {[0.25, 0.5, 0.75].map((f) => (
            <Path key={f} d={`M0 ${h * f}H${w}`} strokeWidth="1" strokeDasharray="2 4" className="stroke-border" />
          ))}
          <Path d={area} className="fill-primary" opacity="0.14" />
          <Path d={line} fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-primary" />
        </Svg>
        <View className="absolute size-3 rounded-full border-2 border-background bg-primary" style={{ left: `${(best / Math.max(pts.length - 1, 1)) * 100}%`, top: xy[best][1] - 6, marginLeft: -6 }} />
      </View>
      {media.labels ? (
        <View className="mt-2 flex-row justify-between">
          {media.labels.map((l, i) => (
            <Text key={i} className={i === best ? "w-4 text-center text-[11px] font-bold text-card-foreground" : "w-4 text-center text-[11px] text-muted-foreground"}>{l}</Text>
          ))}
        </View>
      ) : null}
    </View>
  )
}

function Quote({ media }: { media: Extract<FeedMedia, { kind: "quote" }> }) {
  return (
    <View className="rounded-3xl bg-primary px-6 pb-6 pt-5">
      <Svg viewBox="0 0 40 30" className="h-8 w-10" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Path d="M0 30V17C0 7 5 1 15 0v6c-5 1-7 4-7 9h7v15zm22 0V17c0-10 5-16 15-17v6c-5 1-7 4-7 9h7v15z" className="fill-primary-foreground" />
      </Svg>
      <Text className="mt-4 text-[28px] font-bold leading-[34px] tracking-tight text-primary-foreground">{media.text}</Text>
      <View className="mt-5 h-px bg-primary-foreground opacity-40" />
      <Text className="mt-3 text-[13px] font-medium text-primary-foreground">{media.source}</Text>
    </View>
  )
}

export function SocialFeed({
  title = "Commons",
  stories = STORIES,
  you = { name: "Mira Castellan" },
  posts = POSTS,
  liked = [],
  saved = [],
  onLike,
  onSave,
  onComment,
  onShare,
  onMore,
  onOpenStory,
  onAddStory,
  unread = true,
  onNotifications,
  onMessages,
  tabs = TABS,
  activeTab = "home",
  onTabPress,
  onCreate,
}: SocialFeedProps) {
  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-5 pb-1 pt-1">
        <Text accessibilityRole="header" className="flex-1 text-[28px] font-bold tracking-tight text-foreground">{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={unread ? "Notifications, new" : "Notifications"} onPress={onNotifications} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="bell" className="size-6 text-foreground" />
          {unread ? <View className="absolute right-2.5 top-2.5 size-2.5 rounded-full border-2 border-background bg-primary" /> : null}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Messages" onPress={onMessages} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="send" className="size-6 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Stories" contentContainerClassName="gap-3 px-4 pb-4 pt-2">
          <Pressable accessibilityRole="button" accessibilityLabel="Add to your story" onPress={onAddStory} className="w-[68px] items-center active:opacity-70">
            <View className="size-[68px] items-center justify-center rounded-full border border-border p-[3px]">
              <Avatar name={you.name} initials={you.initials} size="size-[60px]" text="text-base" />
              <View className="absolute bottom-0 right-0 size-6 items-center justify-center rounded-full border-2 border-background bg-primary">
                <Icon name="plus" strokeWidth={2.5} className="size-3.5 text-primary-foreground" />
              </View>
            </View>
            <Text numberOfLines={1} className="mt-1.5 text-xs font-medium text-muted-foreground">Your story</Text>
          </Pressable>
          {stories.map((s) => (
            <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`${s.name}'s story${s.seen ? ", seen" : ", new"}`} onPress={() => onOpenStory?.(s.id)} className="w-[68px] items-center active:opacity-70">
              <View className={s.seen ? "size-[68px] items-center justify-center rounded-full border border-border p-[3px]" : "size-[68px] items-center justify-center rounded-full border-[2.5px] border-primary p-[2px]"}>
                <Avatar name={s.name} initials={s.initials} size="size-[58px]" text="text-base" />
              </View>
              <Text numberOfLines={1} className={s.seen ? "mt-1.5 text-xs text-muted-foreground" : "mt-1.5 text-xs font-semibold text-foreground"}>{s.name.split(" ")[0]}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View className="h-px bg-border" />

        {posts.map((p) => {
          const isLiked = liked.includes(p.id)
          const isSaved = saved.includes(p.id)
          const likes = p.likes + (isLiked ? 1 : 0)
          return (
            <View key={p.id} className="pt-4">
              <View className="flex-row items-center gap-3 pl-4 pr-2">
                <Avatar name={p.author} initials={p.initials} />
                <View className="flex-1">
                  <View className="flex-row items-center gap-1.5">
                    <Text numberOfLines={1} className="shrink text-[15px] font-semibold text-foreground">{p.author}</Text>
                    <Text className="text-[13px] text-muted-foreground">· {p.time}</Text>
                  </View>
                  {p.byline ? <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{p.byline}</Text> : null}
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`More about ${p.author}'s post`} onPress={() => onMore?.(p.id)} className="size-11 items-center justify-center rounded-full active:bg-muted">
                  <Icon name="more" strokeWidth={2.5} className="size-5 text-foreground" />
                </Pressable>
              </View>

              <View className="mt-3 px-4">
                {p.media.kind === "photo" ? (
                  <Image source={{ uri: p.media.image }} accessibilityLabel={p.media.label} className="h-[300px] w-full rounded-3xl bg-muted" />
                ) : p.media.kind === "chart" ? (
                  <Chart media={p.media} />
                ) : (
                  <Quote media={p.media} />
                )}
              </View>

              <View className="mt-1 flex-row items-center px-2">
                <Pressable accessibilityRole="button" accessibilityLabel={isLiked ? `Unlike, ${likes} likes` : `Like, ${likes} likes`} accessibilityState={{ selected: isLiked }} onPress={() => onLike?.(p.id)} className="min-h-11 flex-row items-center gap-1.5 rounded-full px-2 active:bg-muted">
                  <Icon name="heart" filled={isLiked} className={isLiked ? "size-6 text-primary" : "size-6 text-foreground"} />
                  <Text className="text-sm font-semibold text-foreground">{count(likes)}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Comments, ${p.comments}`} onPress={() => onComment?.(p.id)} className="min-h-11 flex-row items-center gap-1.5 rounded-full px-2 active:bg-muted">
                  <Icon name="chat" className="size-6 text-foreground" />
                  <Text className="text-sm font-semibold text-foreground">{count(p.comments)}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Share" onPress={() => onShare?.(p.id)} className="size-11 items-center justify-center rounded-full active:bg-muted">
                  <Icon name="share" className="size-6 text-foreground" />
                </Pressable>
                <View className="flex-1" />
                <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? "Remove from saved" : "Save"} accessibilityState={{ selected: isSaved }} onPress={() => onSave?.(p.id)} className="size-11 items-center justify-center rounded-full active:bg-muted">
                  <Icon name="bookmark" filled={isSaved} className={isSaved ? "size-6 text-primary" : "size-6 text-foreground"} />
                </Pressable>
              </View>

              <View className="px-4">
                {p.caption ? (
                  <Text className="text-[15px] leading-[21px] text-foreground">
                    <Text className="text-[15px] font-semibold text-foreground">{p.author.split(" ")[0]} </Text>
                    {p.caption}
                  </Text>
                ) : null}
                {p.comments > 0 ? (
                  <Pressable accessibilityRole="button" onPress={() => onComment?.(p.id)} className="mt-1 min-h-11 justify-center rounded-2xl bg-muted px-3 py-2 active:opacity-70">
                    {p.topComment ? (
                      <View className="flex-row gap-1.5">
                        <Text className="text-sm font-semibold text-foreground">{p.topComment.name.split(" ")[0]}</Text>
                        <Text numberOfLines={1} className="flex-1 text-sm text-foreground">{p.topComment.text}</Text>
                      </View>
                    ) : null}
                    <Text className="mt-0.5 text-[13px] text-muted-foreground">View all {p.comments} comments</Text>
                  </Pressable>
                ) : null}
              </View>
              <View className="mt-4 h-px bg-border" />
            </View>
          )
        })}
      </ScrollView>

      <View accessibilityRole="tablist" className="flex-row items-center border-t border-border bg-card px-2 pb-2 pt-1.5">
        {tabs.map((tab) => {
          const on = tab.id === activeTab
          if (tab.id === "create") {
            return (
              <View key={tab.id} className="flex-1 items-center">
                <Pressable accessibilityRole="button" accessibilityLabel="New post" onPress={onCreate} className="h-11 w-14 items-center justify-center rounded-2xl bg-primary active:opacity-80">
                  <Icon name="plus" strokeWidth={2.25} className="size-6 text-primary-foreground" />
                </Pressable>
              </View>
            )
          }
          return (
            <Pressable key={tab.id} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: on }} onPress={() => onTabPress?.(tab.id)} className="min-h-12 flex-1 items-center justify-center gap-1 rounded-2xl active:bg-muted">
              <Icon name={tab.icon} filled={on && tab.icon === "heart"} strokeWidth={on ? 2.1 : 1.75} className={on ? "size-6 text-foreground" : "size-6 text-muted-foreground"} />
              <View className={on ? "size-1 rounded-full bg-primary" : "size-1 rounded-full bg-card"} />
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
