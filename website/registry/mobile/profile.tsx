// designlang mobile: Profile.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons and drawn tiles in ./lib/icons.
// A tile shows a photograph when it is given one, and a drawing when not.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg, type IconName } from "./lib/icons"

/** The drawing shown in a tile. Each one is built from theme colours. */
export type ProfileArt = "sun" | "hills" | "arch" | "bands" | "dots" | "waves" | "rings" | "steps"

export type ProfileTile = {
  id: string
  /** The address of the post's photograph. Left out, the tile shows its drawing. */
  image?: string
  /** The drawing shown when there is no photograph. */
  art?: ProfileArt
  /** What the tile shows, for screen readers. */
  label: string
}

export type ProfileStat = { label: string; value: string }

export type ProfileNavItem = { id: string; label: string; icon: IconName }

export type ProfileProps = {
  name?: string
  handle?: string
  bio?: string
  /** Three read best: they share one row. */
  stats?: ProfileStat[]
  posts?: ProfileTile[]
  saved?: ProfileTile[]
  /** The bottom bar's items, and which one is current. */
  navItems?: ProfileNavItem[]
  activeNav?: string
  onNavigate?: (id: string) => void
  onEdit?: () => void
  onShare?: () => void
  onSettings?: () => void
  onOpenTile?: (tile: ProfileTile) => void
}

const POSTS: ProfileTile[] = [
  { id: "p1", art: "sun", label: "Sunrise over the bay" },
  { id: "p2", art: "arch", label: "Doorway on Calder Street" },
  { id: "p3", art: "waves", label: "Low tide" },
  { id: "p4", art: "dots", label: "Market stall, oranges" },
  { id: "p5", art: "hills", label: "The ridge walk" },
  { id: "p6", art: "bands", label: "Awning in the afternoon" },
  { id: "p7", art: "rings", label: "Rain on the pond" },
  { id: "p8", art: "steps", label: "Stairs to the pier" },
  { id: "p9", art: "sun", label: "Last light" },
]

const SAVED: ProfileTile[] = [
  { id: "s1", art: "rings", label: "Tree rings, by Ines" },
  { id: "s2", art: "hills", label: "North shore, by Tomas" },
  { id: "s3", art: "steps", label: "Library stairs, by Wren" },
  { id: "s4", art: "bands", label: "Deck chairs, by Ines" },
  { id: "s5", art: "arch", label: "Old gate, by Odile" },
]

const NAV: ProfileNavItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "explore", label: "Explore", icon: "compass" },
  { id: "new", label: "New", icon: "plus" },
  { id: "inbox", label: "Inbox", icon: "bell" },
  { id: "profile", label: "Profile", icon: "user" },
]

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("")

// One drawn tile, on a 100 by 100 grid. Token classes only, so it takes the brand's colours.
function Art({ art }: { art: ProfileArt }) {
  return (
    <Svg viewBox="0 0 100 100" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {art === "sun" ? (
        <>
          <Rect width="100" height="100" className="fill-secondary" />
          <Circle cx="50" cy="56" r="24" className="fill-primary" />
          <Rect y="62" width="100" height="38" className="fill-muted" />
          <Rect x="26" y="72" width="48" height="4" rx="2" className="fill-primary" />
          <Rect x="36" y="83" width="28" height="4" rx="2" className="fill-border" />
        </>
      ) : null}
      {art === "hills" ? (
        <>
          <Rect width="100" height="100" className="fill-muted" />
          <Circle cx="74" cy="26" r="9" className="fill-primary" />
          <Path d="M0 72L28 40l22 24 18-18 32 30v24H0z" className="fill-border" />
          <Path d="M0 84c18-16 34-16 50-4s32 8 50-6v26H0z" className="fill-primary" />
        </>
      ) : null}
      {art === "arch" ? (
        <>
          <Rect width="100" height="100" className="fill-accent" />
          <Path d="M24 100V52a26 26 0 0 1 52 0v48z" className="fill-primary" />
          <Path d="M38 100V54a12 12 0 0 1 24 0v46z" className="fill-card" />
          <Rect y="92" width="100" height="8" className="fill-border" />
        </>
      ) : null}
      {art === "bands" ? (
        <>
          <Rect width="100" height="100" className="fill-card" />
          <Path d="M0 0h22L0 22z" className="fill-primary" />
          <Path d="M48 0h26L0 74V48z" className="fill-secondary" />
          <Path d="M100 0v26L26 100H0z" className="fill-primary" />
          <Path d="M100 52v26l-22 22H52z" className="fill-border" />
        </>
      ) : null}
      {art === "dots" ? (
        <>
          <Rect width="100" height="100" className="fill-muted" />
          {[0, 1, 2].map((row) =>
            [0, 1, 2].map((col) => (
              <Circle key={`${row}-${col}`} cx={22 + col * 28} cy={22 + row * 28} r="10" className={(row + col) % 2 === 0 ? "fill-primary" : "fill-border"} />
            )),
          )}
        </>
      ) : null}
      {art === "waves" ? (
        <>
          <Rect width="100" height="100" className="fill-secondary" />
          <Path d="M-5 34c12-10 22-10 34 0s22 10 34 0 22-10 42 0" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-border" />
          <Path d="M-5 54c12-10 22-10 34 0s22 10 34 0 22-10 42 0" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-primary" />
          <Path d="M-5 74c12-10 22-10 34 0s22 10 34 0 22-10 42 0" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-border" />
        </>
      ) : null}
      {art === "rings" ? (
        <>
          <Rect width="100" height="100" className="fill-card" />
          <Circle cx="50" cy="50" r="38" className="fill-muted" />
          <Circle cx="50" cy="50" r="27" className="fill-border" />
          <Circle cx="50" cy="50" r="16" className="fill-primary" />
          <Circle cx="50" cy="50" r="5" className="fill-card" />
        </>
      ) : null}
      {art === "steps" ? (
        <>
          <Rect width="100" height="100" className="fill-accent" />
          <Rect x="0" y="76" width="100" height="24" className="fill-primary" />
          <Rect x="26" y="52" width="74" height="24" className="fill-border" />
          <Rect x="52" y="28" width="48" height="24" className="fill-primary" />
          <Circle cx="24" cy="30" r="8" className="fill-card" />
        </>
      ) : null}
    </Svg>
  )
}

export function Profile({
  name = "Noor Hale",
  handle = "@noor.hale",
  bio = "Walks, small buildings and the sea. Posting one picture a day from Port Avery.",
  stats = [
    { label: "Posts", value: "128" },
    { label: "Followers", value: "2,410" },
    { label: "Following", value: "312" },
  ],
  posts = POSTS,
  saved = SAVED,
  navItems = NAV,
  activeNav = "profile",
  onNavigate,
  onEdit,
  onShare,
  onSettings,
  onOpenTile,
}: ProfileProps) {
  const [tab, setTab] = React.useState<"posts" | "saved">("posts")
  const tiles = tab === "posts" ? posts : saved

  // Rows of three; the last row is padded so its tiles keep their width.
  const rows: (ProfileTile | null)[][] = []
  for (let i = 0; i < tiles.length; i += 3) {
    const row: (ProfileTile | null)[] = tiles.slice(i, i + 3)
    while (row.length < 3) row.push(null)
    rows.push(row)
  }

  return (
    <View className="flex-1 bg-background">
      <View className="h-12 flex-row items-center justify-between pl-5 pr-2">
        <Text className="text-[17px] font-semibold text-foreground">Profile</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={onSettings} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="settings" className="size-6 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-2">
        <View className="flex-row items-center gap-4">
          <View accessibilityRole="image" accessibilityLabel={`${name}'s picture`} className="size-[88px] items-center justify-center rounded-full bg-secondary">
            <Text className="text-[32px] font-bold text-secondary-foreground">{initialsOf(name)}</Text>
          </View>
          <View className="flex-1">
            <Text accessibilityRole="header" numberOfLines={1} className="text-[28px] font-bold leading-8 text-foreground">{name}</Text>
            <Text numberOfLines={1} className="mt-1 text-base text-muted-foreground">{handle}</Text>
          </View>
        </View>

        <Text className="mt-4 text-[15px] leading-[22px] text-foreground">{bio}</Text>

        <View className="mt-5 flex-row rounded-2xl bg-muted py-3">
          {stats.map((stat, index) => (
            <View key={stat.label} accessible accessibilityLabel={`${stat.value} ${stat.label}`} className={index > 0 ? "flex-1 items-center border-l border-border" : "flex-1 items-center"}>
              <Text className="text-xl font-bold text-foreground">{stat.value}</Text>
              <Text className="mt-0.5 text-[13px] text-muted-foreground">{stat.label}</Text>
            </View>
          ))}
        </View>

        <View className="mt-4 flex-row gap-3">
          <Pressable accessibilityRole="button" onPress={onEdit} className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-primary active:opacity-80">
            <Icon name="edit" className="size-[18px] text-primary-foreground" />
            <Text className="text-base font-semibold text-primary-foreground">Edit profile</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Share profile" onPress={onShare} className="size-12 items-center justify-center rounded-2xl border border-border bg-card active:bg-muted">
            <Icon name="share" className="size-5 text-foreground" />
          </Pressable>
        </View>

        <View accessibilityRole="tablist" className="mt-6 flex-row rounded-2xl bg-muted p-1">
          {(["posts", "saved"] as const).map((id) => {
            const on = tab === id
            return (
              <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setTab(id)} className={on ? "h-11 flex-1 flex-row items-center justify-center gap-2 rounded-[14px] border border-border bg-card" : "h-11 flex-1 flex-row items-center justify-center gap-2 rounded-[14px] border border-muted active:opacity-70"}>
                <Icon name={id === "posts" ? "image" : "bookmark"} className={on ? "size-[18px] text-foreground" : "size-[18px] text-muted-foreground"} />
                <Text className={on ? "text-[15px] font-semibold text-foreground" : "text-[15px] font-medium text-muted-foreground"}>{id === "posts" ? "Posts" : "Saved"}</Text>
              </Pressable>
            )
          })}
        </View>

        {rows.length === 0 ? (
          <View className="mt-3 items-center rounded-2xl border border-border bg-card px-6 py-10">
            <Icon name={tab === "posts" ? "image" : "bookmark"} className="size-7 text-muted-foreground" />
            <Text className="mt-3 text-base font-semibold text-foreground">{tab === "posts" ? "No posts yet" : "Nothing saved yet"}</Text>
            <Text className="mt-1 text-center text-sm leading-5 text-muted-foreground">{tab === "posts" ? "Pictures you post will show up here." : "Tap the bookmark on a post to keep it here."}</Text>
          </View>
        ) : (
          <View className="mt-3 gap-2">
            {rows.map((row, index) => (
              <View key={index} className="flex-row items-start gap-2">
                {row.map((tile, col) =>
                  tile ? (
                    <Pressable key={tile.id} accessibilityRole="imagebutton" accessibilityLabel={tile.label} onPress={() => onOpenTile?.(tile)} className="aspect-square flex-1 overflow-hidden rounded-2xl bg-muted active:opacity-70">
                      {/* The button already carries the description, so the picture itself stays silent. */}
                      {tile.image ? (
                        <Image source={{ uri: tile.image }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-full w-full rounded-2xl" />
                      ) : (
                        <Art art={tile.art ?? "sun"} />
                      )}
                    </Pressable>
                  ) : (
                    <View key={`gap-${col}`} className="flex-1" />
                  ),
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View accessibilityRole="tablist" className="flex-row border-t border-border bg-background px-2 pb-1 pt-1.5">
        {navItems.map((item) => {
          const on = item.id === activeNav
          return (
            <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onNavigate?.(item.id)} className="min-h-12 flex-1 items-center justify-center gap-1 active:opacity-70">
              <Icon name={item.icon} strokeWidth={on ? 2.25 : 1.75} className={on ? "size-6 text-primary" : "size-6 text-muted-foreground"} />
              <Text className={on ? "text-[11px] font-semibold text-foreground" : "text-[11px] font-medium text-muted-foreground"}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
