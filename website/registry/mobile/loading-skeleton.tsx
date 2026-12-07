// designlang mobile: Loading skeleton.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Icon } from "./lib/icons"

export type LoadingSkeletonStory = { id: string; name: string; initials: string; /** Not opened yet: drawn with a coloured edge. */ fresh?: boolean }

export type LoadingSkeletonPost = {
  id: string
  author: string
  initials: string
  time: string
  title: string
  /** Two lines at most are shown. */
  body: string
  likes: number
  comments: number
  /** The address of the card's photograph. Left out, the card shows its drawing. */
  image?: string
  /** What the photograph shows, for screen readers. Left out, the photograph is treated as decoration. */
  imageLabel?: string
  /** Which drawn picture the card carries when it has no photograph. */
  art?: "hills" | "city"
}

export type LoadingSkeletonProps = {
  /** False shows muted blocks in the places the feed will fill. */
  loaded?: boolean
  /** Read out by screen readers while the blocks are shown. */
  loadingLabel?: string
  dateLine?: string
  title?: string
  /** The reader's initials, for the round picture in the header. */
  initials?: string
  stories?: LoadingSkeletonStory[]
  posts?: LoadingSkeletonPost[]
  onBell?: () => void
  onStoryPress?: (id: string) => void
  onPostPress?: (id: string) => void
  /** Called with the post and whether it is now liked. */
  onLike?: (id: string, liked: boolean) => void
}

const STORIES: LoadingSkeletonStory[] = [
  { id: "ines", name: "Ines", initials: "IM", fresh: true },
  { id: "tomas", name: "Tomas", initials: "TR", fresh: true },
  { id: "priya", name: "Priya", initials: "PK", fresh: true },
  { id: "noor", name: "Noor", initials: "NA" },
  { id: "caleb", name: "Caleb", initials: "CW" },
  { id: "mei", name: "Mei", initials: "ML" },
]

const POSTS: LoadingSkeletonPost[] = [
  { id: "ridge", author: "Ines Moreau", initials: "IM", time: "2 hours ago", title: "Sunrise on the east ridge", body: "Left the hut at five and had the summit to ourselves. The path down is icy after the second marker.", likes: 48, comments: 6, art: "hills" },
  { id: "market", author: "Tomas Rehak", initials: "TR", time: "Yesterday", title: "A slow morning in the old town", body: "The market opens at eight. Go early for the bread stall on the north corner.", likes: 31, comments: 4, art: "city" },
]

// A muted block standing in for a line of text.
function Bar({ className }: { className: string }) {
  return <View className={`rounded-full bg-border ${className}`} />
}

// The drawn pictures: hills under a sun, or a row of roofs. Token colours only.
function Art({ kind }: { kind: "hills" | "city" }) {
  if (kind === "city") {
    return (
      <View className="h-36 flex-row items-end gap-2 overflow-hidden rounded-2xl bg-accent px-4">
        <View className="absolute bottom-24 left-8 size-8 rounded-full bg-primary opacity-30" />
        <View className="h-14 flex-1 rounded-t-lg bg-primary opacity-40" />
        <View className="h-24 flex-1 rounded-t-lg bg-primary opacity-70" />
        <View className="h-16 flex-1 rounded-t-lg bg-primary opacity-50" />
        <View className="h-28 flex-1 rounded-t-lg bg-primary" />
        <View className="h-20 flex-1 rounded-t-lg bg-primary opacity-60" />
        <View className="h-12 flex-1 rounded-t-lg bg-primary opacity-40" />
      </View>
    )
  }
  return (
    <View className="h-36 overflow-hidden rounded-2xl bg-secondary">
      <View className="absolute bottom-20 right-12 size-10 rounded-full bg-primary opacity-30" />
      <View className="absolute -bottom-28 left-0 size-44 rounded-full bg-primary opacity-40" />
      <View className="absolute -bottom-32 right-0 size-52 rounded-full bg-primary opacity-80" />
    </View>
  )
}

export function LoadingSkeleton({
  loaded = false,
  loadingLabel = "Loading the feed",
  dateLine = "Sunday 6 December",
  title = "Today",
  initials = "MA",
  stories = STORIES,
  posts = POSTS,
  onBell,
  onStoryPress,
  onPostPress,
  onLike,
}: LoadingSkeletonProps) {
  const [liked, setLiked] = React.useState<string[]>([])

  // Every piece below has a fixed box, and the loaded and loading states fill
  // the same boxes, so nothing moves when the content arrives.
  return (
    <View className="flex-1 bg-background" accessibilityState={{ busy: !loaded }}>
      <View className="flex-row items-center gap-3 px-5 pb-3 pt-3">
        <View className="flex-1" accessibilityRole={loaded ? undefined : "progressbar"} accessibilityLabel={loaded ? undefined : loadingLabel}>
          <View className="h-5 justify-center">
            {loaded ? <Text numberOfLines={1} className="text-[13px] font-medium text-muted-foreground">{dateLine}</Text> : <Bar className="h-3 w-28" />}
          </View>
          <View className="h-10 justify-center">
            {loaded ? <Text accessibilityRole="header" numberOfLines={1} className="text-[30px] font-bold leading-10 text-foreground">{title}</Text> : <Bar className="h-7 w-24" />}
          </View>
        </View>
        {loaded ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={onBell} className="size-11 items-center justify-center rounded-full border border-border bg-card active:bg-border">
            <Icon name="bell" className="size-5 text-foreground" />
          </Pressable>
        ) : (
          <View className="size-11 rounded-full bg-border" />
        )}
        {loaded ? (
          <View className="size-11 items-center justify-center rounded-full bg-secondary">
            <Text className="text-sm font-semibold text-secondary-foreground">{initials}</Text>
          </View>
        ) : (
          <View className="size-11 rounded-full bg-border" />
        )}
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <ScrollView horizontal className="h-[104px]" contentContainerClassName="gap-3 px-5 pt-1">
          {(loaded ? stories : stories.slice(0, 6)).map((story) =>
            loaded ? (
              <Pressable key={story.id} accessibilityRole="button" accessibilityLabel={`${story.name}'s story${story.fresh ? ", new" : ""}`} onPress={() => onStoryPress?.(story.id)} className="w-16 items-center active:opacity-70">
                <View className={story.fresh ? "size-16 items-center justify-center rounded-full border-2 border-primary" : "size-16 items-center justify-center rounded-full border-2 border-border"}>
                  <View className="size-[52px] items-center justify-center rounded-full bg-secondary">
                    <Text className="text-base font-semibold text-secondary-foreground">{story.initials}</Text>
                  </View>
                </View>
                <View className="h-7 justify-center">
                  <Text numberOfLines={1} className="text-xs font-medium text-foreground">{story.name}</Text>
                </View>
              </Pressable>
            ) : (
              <View key={story.id} className="w-16 items-center">
                <View className="size-16 rounded-full bg-border" />
                <View className="h-7 justify-center">
                  <Bar className="h-2.5 w-10" />
                </View>
              </View>
            ),
          )}
        </ScrollView>

        <View className="gap-4 px-5 pt-2">
          {posts.map((post) => {
            const on = liked.includes(post.id)
            return (
              <View key={post.id} className="rounded-3xl border border-border bg-background p-4">
                <View className="flex-row items-center gap-3">
                  {loaded ? (
                    <View className="size-10 items-center justify-center rounded-full bg-secondary">
                      <Text className="text-[13px] font-semibold text-secondary-foreground">{post.initials}</Text>
                    </View>
                  ) : (
                    <View className="size-10 rounded-full bg-border" />
                  )}
                  <View className="flex-1">
                    <View className="h-5 justify-center">
                      {loaded ? <Text numberOfLines={1} className="text-[15px] font-semibold text-foreground">{post.author}</Text> : <Bar className="h-3 w-32" />}
                    </View>
                    <View className="h-5 justify-center">
                      {loaded ? <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{post.time}</Text> : <Bar className="h-2.5 w-20" />}
                    </View>
                  </View>
                </View>

                <View className="mt-3">{!loaded ? (
                    <View className="h-36 rounded-2xl bg-border" />
                  ) : post.image ? (
                    <Image source={{ uri: post.image }} accessibilityLabel={post.imageLabel} accessibilityElementsHidden={!post.imageLabel} importantForAccessibility={post.imageLabel ? "yes" : "no-hide-descendants"} className="h-36 w-full rounded-2xl" />
                  ) : (
                    <Art kind={post.art ?? "hills"} />
                  )}</View>

                <View className="mt-3 h-6 justify-center">
                  {loaded ? <Text accessibilityRole="header" numberOfLines={1} className="text-[17px] font-semibold leading-6 text-foreground">{post.title}</Text> : <Bar className="h-4 w-48" />}
                </View>
                <View className="mt-1 h-10">
                  {loaded ? (
                    <Text numberOfLines={2} className="text-sm leading-5 text-muted-foreground">{post.body}</Text>
                  ) : (
                    <View className="flex-1 justify-around">
                      <Bar className="h-2.5 w-full" />
                      <Bar className="h-2.5 w-40" />
                    </View>
                  )}
                </View>

                {loaded ? (
                  <View className="-mx-2 mt-2 h-11 flex-row items-center">
                    <Pressable accessibilityRole="button" accessibilityLabel={`Like, ${post.likes + (on ? 1 : 0)} likes`} accessibilityState={{ selected: on }} onPress={() => { setLiked(on ? liked.filter((id) => id !== post.id) : [...liked, post.id]); onLike?.(post.id, !on) }} className="h-11 min-w-16 flex-row items-center gap-2 rounded-full px-2 active:bg-border">
                      <Icon name="heart" filled={on} className={on ? "size-5 text-primary" : "size-5 text-muted-foreground"} />
                      <Text className="text-sm font-medium text-foreground">{post.likes + (on ? 1 : 0)}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`${post.comments} comments`} onPress={() => onPostPress?.(post.id)} className="h-11 min-w-16 flex-row items-center gap-2 rounded-full px-2 active:bg-border">
                      <Icon name="chat" className="size-5 text-muted-foreground" />
                      <Text className="text-sm font-medium text-foreground">{post.comments}</Text>
                    </Pressable>
                    <View className="flex-1" />
                    <Pressable accessibilityRole="button" accessibilityLabel={`Share ${post.title}`} onPress={() => onPostPress?.(post.id)} className="size-11 items-center justify-center rounded-full active:bg-border">
                      <Icon name="share" className="size-5 text-muted-foreground" />
                    </Pressable>
                  </View>
                ) : (
                  <View className="mt-2 h-11 flex-row items-center gap-4">
                    <Bar className="h-5 w-12" />
                    <Bar className="h-5 w-12" />
                    <View className="flex-1" />
                    <Bar className="h-5 w-5" />
                  </View>
                )}
              </View>
            )
          })}
        </View>
      </ScrollView>
    </View>
  )
}
