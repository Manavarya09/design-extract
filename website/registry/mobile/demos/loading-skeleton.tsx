import * as React from "react"
import { Pressable, Text, View } from "react-native"

import { LoadingSkeleton } from "../loading-skeleton"

// The bar at the bottom belongs to the demo: it swaps the loading state for
// the loaded one, so the two can be compared in place.
export default function LoadingSkeletonDemo() {
  const [loaded, setLoaded] = React.useState(false)
  return (
    <View className="flex-1 bg-background">
      <LoadingSkeleton loaded={loaded} />
      <View className="border-t border-border bg-background px-5 pb-4 pt-3">
        <Pressable accessibilityRole="button" onPress={() => setLoaded(!loaded)} className="h-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80">
          <Text className="text-base font-semibold text-primary-foreground">{loaded ? "Show the loading state" : "Show the loaded feed"}</Text>
        </Pressable>
      </View>
    </View>
  )
}
