import * as React from "react"
import { Pressable, Text, View } from "react-native"

import { photo, photoAlt } from "../../preview/photos"
import { LoadingSkeleton, type LoadingSkeletonPost } from "../loading-skeleton"

const POSTS: LoadingSkeletonPost[] = [
  { id: "ridge", author: "Ines Moreau", initials: "IM", time: "2 hours ago", title: "Morning on the east ridge", body: "Left the hut at five and had the summit to ourselves. The path down is icy after the second marker.", likes: 48, comments: 6, image: photo("mountain-ridge"), imageLabel: photoAlt("mountain-ridge") },
  { id: "market", author: "Tomas Rehak", initials: "TR", time: "Yesterday", title: "First train out", body: "The platform is empty until half past six. Stand at the far end for the light.", likes: 31, comments: 4, image: photo("station"), imageLabel: photoAlt("station") },
]

// The bar at the bottom belongs to the demo: it swaps the loading state for
// the loaded one, so the two can be compared in place.
export default function LoadingSkeletonDemo() {
  const [loaded, setLoaded] = React.useState(false)
  return (
    <View className="flex-1 bg-background">
      <LoadingSkeleton loaded={loaded} posts={POSTS} />
      <View className="border-t border-border bg-background px-5 pb-4 pt-3">
        <Pressable accessibilityRole="button" onPress={() => setLoaded(!loaded)} className="h-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80">
          <Text className="text-base font-semibold text-primary-foreground">{loaded ? "Show the loading state" : "Show the loaded feed"}</Text>
        </Pressable>
      </View>
    </View>
  )
}
