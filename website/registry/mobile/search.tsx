// designlang mobile: Search.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Icon } from "./lib/icons"

export type SearchItem = {
  id: string
  title: string
  author: string
  /** Matched against the chips, and searched along with the title and author. */
  category: string
  /** A short extra fact, such as "312 pages". */
  detail?: string
  /** Out of five, shown beside a star. */
  rating?: string
  /** Which theme colour the drawn cover uses. */
  cover?: "primary" | "secondary" | "accent"
}

export type SearchProps = {
  title?: string
  placeholder?: string
  /** Everything that can be found. The screen filters it as the person types. */
  items?: SearchItem[]
  /** The chips after "All". Left out, they are the categories found in items. */
  categories?: string[]
  /** Earlier searches, newest first. Shown while the field is empty. */
  recent?: string[]
  /** The heading over the list while the field is empty. */
  browseHeading?: string
  onRemoveRecent?: (term: string) => void
  onClearRecent?: () => void
  /** Called when a search is sent from the keyboard, with the trimmed text. */
  onSearch?: (term: string) => void
  onOpenItem?: (id: string) => void
}

const ITEMS: SearchItem[] = [
  { id: "1", title: "The Salt Road", author: "Imre Calloway", category: "Fiction", detail: "312 pages", rating: "4.6", cover: "primary" },
  { id: "2", title: "A Short History of Harbours", author: "Nadia Okafor", category: "History", detail: "268 pages", rating: "4.3", cover: "secondary" },
  { id: "3", title: "Bread Without a Clock", author: "Tomas Lindqvist", category: "Cooking", detail: "84 recipes", rating: "4.8", cover: "accent" },
  { id: "4", title: "Small Weather", author: "Priya Venkataraman", category: "Science", detail: "224 pages", rating: "4.4", cover: "secondary" },
  { id: "5", title: "The Lighthouse Ledger", author: "Imre Calloway", category: "Fiction", detail: "401 pages", rating: "4.1", cover: "accent" },
  { id: "6", title: "Maps Before Roads", author: "Odile Ferrant", category: "History", detail: "356 pages", rating: "4.5", cover: "primary" },
  { id: "7", title: "One Pot, Six Evenings", author: "Hana Sato", category: "Cooking", detail: "60 recipes", rating: "4.7", cover: "secondary" },
  { id: "8", title: "How Rivers Decide", author: "Samuel Adeyemi", category: "Science", detail: "198 pages", rating: "4.2", cover: "primary" },
]

const COVERS = {
  primary: { box: "bg-primary", ink: "bg-primary-foreground" },
  secondary: { box: "bg-secondary", ink: "bg-secondary-foreground" },
  accent: { box: "bg-accent", ink: "bg-accent-foreground" },
} as const

// A book cover, drawn: a spine, two title bars and a mark.
function Cover({ tone = "secondary" }: { tone?: keyof typeof COVERS }) {
  const c = COVERS[tone]
  return (
    <View className={`h-[72px] w-[54px] flex-row overflow-hidden rounded-lg border border-border ${c.box}`}>
      <View className={`w-1 opacity-30 ${c.ink}`} />
      <View className="flex-1 justify-between px-2 py-2.5">
        <View className="gap-1">
          <View className={`h-1 w-7 rounded-full opacity-90 ${c.ink}`} />
          <View className={`h-1 w-4 rounded-full opacity-60 ${c.ink}`} />
        </View>
        <View className={`size-3 rounded-full opacity-80 ${c.ink}`} />
      </View>
    </View>
  )
}

export function Search({
  title = "Search",
  placeholder = "Titles, authors, subjects",
  items = ITEMS,
  categories,
  recent = ["harbours", "Imre Calloway", "bread"],
  browseHeading = "Popular this week",
  onRemoveRecent,
  onClearRecent,
  onSearch,
  onOpenItem,
}: SearchProps) {
  const [query, setQuery] = React.useState("")
  const [picked, setPicked] = React.useState("All")

  const chips = ["All", ...(categories ?? [...new Set(items.map((item) => item.category))])]
  const term = query.trim().toLowerCase()
  const found = items.filter(
    (item) =>
      (picked === "All" || item.category === picked) &&
      (!term || `${item.title} ${item.author} ${item.category}`.toLowerCase().includes(term)),
  )
  const heading = term ? `${found.length} ${found.length === 1 ? "result" : "results"}` : picked === "All" ? browseHeading : picked

  return (
    <View className="flex-1 bg-background">
      <View className="px-5 pt-4">
        <Text accessibilityRole="header" className="text-[32px] font-bold leading-10 text-foreground">{title}</Text>
        <View className="mt-4 h-[52px] flex-row items-center gap-3 rounded-2xl border border-input bg-card pl-4 pr-1">
          <Icon name="search" className="size-5 text-muted-foreground" />
          <TextInput
            accessibilityLabel={title}
            value={query}
            onChangeText={setQuery}
            placeholder={placeholder}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => { if (term) onSearch?.(query.trim()) }}
            className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear the search" onPress={() => setQuery("")} className="size-11 items-center justify-center active:opacity-70">
              <View className="size-6 items-center justify-center rounded-full bg-muted">
                <Icon name="x" strokeWidth={2.25} className="size-3.5 text-foreground" />
              </View>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="mt-3">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-5">
          {chips.map((chip) => {
            const on = chip === picked
            return (
              <Pressable key={chip} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setPicked(chip)} className="min-h-11 min-w-11 justify-center active:opacity-70">
                <View className={on ? "h-9 items-center justify-center rounded-full border border-primary bg-primary px-4" : "h-9 items-center justify-center rounded-full border border-border bg-card px-4"}>
                  <Text className={on ? "text-sm font-semibold text-primary-foreground" : "text-sm font-medium text-foreground"}>{chip}</Text>
                </View>
              </Pressable>
            )
          })}
        </ScrollView>
      </View>

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled" contentContainerClassName="px-5 pb-8 pt-3">
        {!term && recent.length ? (
          <View className="mb-5">
            <View className="flex-row items-center justify-between">
              <Text accessibilityRole="header" className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Recent searches</Text>
              <Pressable accessibilityRole="button" onPress={onClearRecent} className="min-h-11 justify-center active:opacity-70">
                <Text className="text-sm font-medium text-foreground underline">Clear all</Text>
              </Pressable>
            </View>
            <View className="rounded-2xl border border-border bg-card pl-4 pr-1">
              {recent.map((entry, index) => (
                <View key={entry} className={index ? "flex-row items-center border-t border-border" : "flex-row items-center"}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Search for ${entry}`} onPress={() => setQuery(entry)} className="min-h-12 flex-1 flex-row items-center gap-3 active:opacity-70">
                    <Icon name="clock" className="size-5 text-muted-foreground" />
                    <Text numberOfLines={1} className="flex-1 text-base text-foreground">{entry}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${entry} from recent searches`} onPress={() => onRemoveRecent?.(entry)} className="size-11 items-center justify-center rounded-full active:bg-muted">
                    <Icon name="x" className="size-4 text-muted-foreground" />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {found.length ? (
          <View>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" className="pb-1 pt-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{heading}</Text>
            {found.map((item, index) => (
              <Pressable key={item.id} accessibilityRole="button" onPress={() => onOpenItem?.(item.id)} className={index ? "flex-row items-center gap-4 border-t border-border py-3 active:opacity-70" : "flex-row items-center gap-4 py-3 active:opacity-70"}>
                <Cover tone={item.cover} />
                <View className="flex-1 gap-1">
                  <Text numberOfLines={1} className="text-[17px] font-semibold leading-6 text-foreground">{item.title}</Text>
                  <Text numberOfLines={1} className="text-[15px] leading-5 text-muted-foreground">{item.author}</Text>
                  <View className="mt-0.5 flex-row items-center gap-1.5">
                    {item.rating ? <Icon name="star" filled className="size-3.5 text-primary" /> : null}
                    <Text numberOfLines={1} className="flex-1 text-[13px] leading-5 text-muted-foreground">
                      {[item.rating, item.category, item.detail].filter(Boolean).join("  ·  ")}
                    </Text>
                  </View>
                </View>
                <Icon name="chevron-right" className="size-5 text-muted-foreground" />
              </Pressable>
            ))}
          </View>
        ) : (
          <View accessibilityLiveRegion="polite" className="items-center px-4 pt-14">
            <View className="size-20 items-center justify-center rounded-full bg-muted">
              <Icon name="search" className="size-9 text-muted-foreground" />
            </View>
            <Text accessibilityRole="header" className="mt-6 text-center text-[22px] font-bold leading-7 text-foreground">Nothing found</Text>
            <Text className="mt-2 text-center text-base leading-6 text-muted-foreground">
              {term ? `No matches for "${query.trim()}"` : "No matches"}
              {picked === "All" ? "." : ` in ${picked}.`} Check the spelling, or try fewer words.
            </Text>
            <Pressable accessibilityRole="button" onPress={() => { setQuery(""); setPicked("All") }} className="mt-6 h-12 items-center justify-center rounded-2xl bg-primary px-6 active:opacity-80">
              <Text className="text-base font-semibold text-primary-foreground">Clear the search</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  )
}
