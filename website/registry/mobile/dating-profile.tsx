// designlang mobile: Dating profile.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Icon } from "./lib/icons"

export type DatingProfilePrompt = {
  /** The question, such as "A perfect Sunday". */
  label: string
  answer: string
}

export type DatingProfilePerson = {
  id: string
  firstName: string
  age: number
  /** How far away, in words: "3 km away". */
  distance: string
  /** A line under the name, such as "Ceramicist in Porto". */
  about?: string
  /** The address of a photograph for the top of the card. Never a face: a place or a thing they love. Leave out for a drawn stand-in. */
  image?: string
  /** What the photograph shows, for screen readers. */
  imageLabel?: string
  verified?: boolean
  prompts?: DatingProfilePrompt[]
  interests?: string[]
}

export type DatingProfileProps = {
  title?: string
  /** The first is the open card; the next peeks out behind it. */
  people?: DatingProfilePerson[]
  onPass?: (id: string) => void
  onSuperLike?: (id: string) => void
  onLike?: (id: string) => void
  onFilter?: () => void
}

const PEOPLE: DatingProfilePerson[] = [
  {
    id: "ines",
    firstName: "Ines",
    age: 29,
    distance: "3 km away",
    about: "Ceramicist in Porto",
    verified: true,
    prompts: [
      { label: "A perfect Sunday", answer: "An early swim at the lake, a long lunch, and throwing pots until the light goes." },
      { label: "I'm known for", answer: "Bringing a thermos of tea to every hike, even in August." },
    ],
    interests: ["Wild swimming", "Pottery", "Film photos", "Hiking", "Jazz records"],
  },
  { id: "noor", firstName: "Noor", age: 31, distance: "6 km away", about: "Sound engineer" },
]

export function DatingProfile({ title = "Discover", people = PEOPLE, onPass, onSuperLike, onLike, onFilter }: DatingProfileProps) {
  const person = people[0]
  const next = people[1]

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-5 pt-1">
        <Text accessibilityRole="header" className="flex-1 text-[28px] font-bold leading-9 tracking-tight text-foreground">{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Filters" onPress={onFilter} className="size-11 items-center justify-center rounded-full border border-border active:bg-muted">
          <Icon name="settings" className="size-5 text-foreground" />
        </Pressable>
      </View>

      {!person ? (
        <View className="flex-1 items-center justify-center px-10">
          <Text className="text-center text-lg font-semibold text-foreground">No one new nearby</Text>
          <Text className="mt-1 text-center text-[15px] text-muted-foreground">Check back later, or widen your distance in Filters.</Text>
        </View>
      ) : (
        <ScrollView className="flex-1" contentContainerClassName="px-4 pb-4 pt-5">
          {/* The next card, peeking out behind the open one. */}
          {next ? (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View className="-mb-10 h-12 rounded-t-3xl border border-border bg-muted opacity-60" style={{ marginLeft: 34, marginRight: 34 }} />
              <View className="-mb-6 h-12 flex-row items-start justify-center rounded-t-3xl border border-border bg-card pt-1" style={{ marginLeft: 16, marginRight: 16 }}>
                <Text numberOfLines={1} className="text-xs font-semibold text-muted-foreground">Next: {next.firstName}, {next.age}</Text>
              </View>
            </View>
          ) : null}

          <View accessibilityLabel={`${person.firstName}, ${person.age}, ${person.distance}`} className="overflow-hidden rounded-3xl border border-border bg-card shadow-xl">
            <View className="h-[340px] bg-muted">
              {person.image ? (
                <Image source={{ uri: person.image }} accessibilityLabel={person.imageLabel ?? `A photograph from ${person.firstName}`} className="h-[340px] w-full" />
              ) : (
                <View className="h-[340px] items-center justify-center bg-muted">
                  <Text className="text-[96px] font-bold text-muted-foreground">{person.firstName.slice(0, 1)}</Text>
                </View>
              )}
              <View className="absolute left-3 right-3 top-3 flex-row gap-1.5">
                <View className="h-1 flex-1 rounded-full bg-background" />
                <View className="h-1 flex-1 rounded-full bg-background opacity-50" />
                <View className="h-1 flex-1 rounded-full bg-background opacity-50" />
              </View>
              <View className="absolute bottom-3 left-3 right-3 rounded-2xl bg-background px-4 py-3">
                <View className="flex-row items-center gap-2">
                  <Text numberOfLines={1} className="text-[28px] font-bold leading-[34px] tracking-tight text-foreground">{person.firstName}, {person.age}</Text>
                  {person.verified ? (
                    <View accessibilityLabel="Verified" className="size-6 items-center justify-center rounded-full bg-primary">
                      <Icon name="check" strokeWidth={3} className="size-3.5 text-primary-foreground" />
                    </View>
                  ) : null}
                </View>
                <View className="mt-0.5 flex-row items-center gap-1.5">
                  <Icon name="pin" className="size-4 text-muted-foreground" />
                  <Text numberOfLines={1} className="flex-1 text-sm text-muted-foreground">{[person.distance, person.about].filter(Boolean).join("  ·  ")}</Text>
                </View>
              </View>
            </View>

            <View className="gap-3 p-3">
              {(person.prompts ?? []).map((p) => (
                <View key={p.label} className="rounded-2xl bg-muted px-4 pb-4 pt-3">
                  <Text className="text-xs font-bold uppercase tracking-[1px] text-foreground">{p.label}</Text>
                  <Text className="mt-1.5 text-[19px] font-semibold leading-[26px] text-foreground">{p.answer}</Text>
                </View>
              ))}
              {person.interests?.length ? (
                <View className="px-1 pb-1 pt-1">
                  <Text className="text-xs font-semibold uppercase tracking-[1px] text-muted-foreground">Into</Text>
                  <View className="mt-2 flex-row flex-wrap gap-2">
                    {person.interests.map((t) => (
                      <View key={t} className="rounded-full border border-border bg-background px-3.5 py-1.5">
                        <Text className="text-sm font-medium text-foreground">{t}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        </ScrollView>
      )}

      {person ? (
        <View className="flex-row items-center justify-center gap-5 px-5 pb-3 pt-3">
          <Pressable accessibilityRole="button" accessibilityLabel={`Pass on ${person.firstName}`} onPress={() => onPass?.(person.id)} className="size-16 items-center justify-center rounded-full border border-border bg-card shadow-lg active:bg-muted">
            <Icon name="x" strokeWidth={2.5} className="size-7 text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Super like ${person.firstName}`} onPress={() => onSuperLike?.(person.id)} className="size-12 items-center justify-center rounded-full bg-secondary active:opacity-80">
            <Icon name="star" filled className="size-5 text-secondary-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Like ${person.firstName}`} onPress={() => onLike?.(person.id)} className="size-16 items-center justify-center rounded-full bg-primary shadow-lg active:opacity-80">
            <Icon name="heart" filled className="size-7 text-primary-foreground" />
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}
