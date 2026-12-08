// designlang mobile: Language lesson.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the speaker and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, Path, Svg } from "./lib/icons"

export type LanguageLessonChoice = {
  id: string
  text: string
}

export type LanguageLessonQuestion = {
  id: string
  /** What to do, such as "Pick the meaning". */
  instruction: string
  /** The sentence to read, in the language being learned. Each word is drawn with a dotted rule under it. */
  sentence: string
  /** Four read best. */
  choices: LanguageLessonChoice[]
  /** The id of the right choice. */
  answer: string
  /** The sentence in the learner's own language, shown after a right answer. */
  translation: string
}

export type LanguageLessonProps = {
  /** A short tag above the instruction, such as "New phrase". */
  tag?: string
  question?: LanguageLessonQuestion
  /** How far through the lesson, from 0 to 1. */
  progress?: number
  /** Lives left, and the most there can be. */
  hearts?: number
  maxHearts?: number
  /** The id of the choice picked. */
  selected?: string
  onSelect?: (id: string) => void
  /** Whether the answer has been checked: the choices show right and wrong, and the feedback panel rises. */
  checked?: boolean
  onCheck?: () => void
  onContinue?: () => void
  onSpeak?: () => void
  onClose?: () => void
  /** A short note beside Correct, such as "+10 points". */
  reward?: string
}

const QUESTION: LanguageLessonQuestion = {
  id: "q1",
  instruction: "Pick the meaning",
  sentence: "O comboio sai às nove da manhã.",
  choices: [
    { id: "a", text: "The train leaves at nine in the morning." },
    { id: "b", text: "The bus arrives at nine tonight." },
    { id: "c", text: "The train was late this morning." },
    { id: "d", text: "We leave the station at noon." },
  ],
  answer: "a",
  translation: "The train leaves at nine in the morning.",
}

const KEYS = ["A", "B", "C", "D", "E", "F"]

// A loudspeaker with two waves, on a 24 by 24 grid.
function Speaker() {
  return (
    <Svg viewBox="0 0 24 24" fill="none" className="size-7" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M3.5 9.5h3.5L12 5v14l-5-4.5H3.5z" strokeWidth={1.5} strokeLinejoin="round" className="fill-primary-foreground stroke-primary-foreground" />
      <Path d="M15.5 9a4.2 4.2 0 0 1 0 6" strokeWidth={2} strokeLinecap="round" className="stroke-primary-foreground" />
      <Path d="M18.2 6.3a8 8 0 0 1 0 11.4" strokeWidth={2} strokeLinecap="round" className="stroke-primary-foreground" />
    </Svg>
  )
}

export function LanguageLesson({
  tag = "New phrase",
  question = QUESTION,
  progress = 0.45,
  hearts = 4,
  maxHearts = 5,
  selected,
  onSelect,
  checked = false,
  onCheck,
  onContinue,
  onSpeak,
  onClose,
  reward = "+10 points",
}: LanguageLessonProps) {
  const right = checked && selected === question.answer
  const answer = question.choices.find((c) => c.id === question.answer)
  const share = Math.min(1, Math.max(0, progress))

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Leave the lesson" onPress={onClose} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="x" strokeWidth={2} className="size-6 text-muted-foreground" />
        </Pressable>
        <View accessibilityRole="progressbar" accessibilityLabel="Lesson progress" accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }} className="h-4 flex-1 overflow-hidden rounded-full bg-muted">
          <View className="h-4 rounded-full bg-primary" style={{ width: `${share * 100}%` }}>
            <View className="mx-2 mt-1 h-1 rounded-full bg-primary-foreground opacity-30" />
          </View>
        </View>
        <View accessibilityLabel={`${hearts} of ${maxHearts} lives left`} className="mr-2 flex-row items-center gap-1">
          <Icon name="heart" filled className="size-6 text-primary" />
          <Text className="text-[17px] font-bold text-foreground">{hearts}</Text>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-4">
        <View className="flex-row items-center gap-2">
          <View className="rounded-full bg-secondary px-3 py-1">
            <Text className="text-xs font-bold uppercase tracking-[1px] text-secondary-foreground">{tag}</Text>
          </View>
          <Text className="text-[15px] font-medium text-muted-foreground">{question.instruction}</Text>
        </View>

        <View className="mt-5 flex-row items-start gap-4">
          <Pressable accessibilityRole="button" accessibilityLabel="Hear the sentence" onPress={onSpeak} className="size-16 items-center justify-center rounded-2xl bg-primary active:opacity-80">
            <Speaker />
          </Pressable>
          <View className="flex-1 flex-row flex-wrap gap-x-2 gap-y-1">
            {question.sentence.split(" ").map((word, i) => (
              <View key={`${word}-${i}`} className="border-b-2 border-dotted border-border pb-0.5">
                <Text className="text-[26px] font-bold leading-[34px] tracking-tight text-foreground">{word}</Text>
              </View>
            ))}
          </View>
        </View>

        <View accessibilityRole="radiogroup" accessibilityLabel="Answers" className="mt-7 gap-3">
          {question.choices.map((c, i) => {
            const picked = c.id === selected
            const isAnswer = c.id === question.answer
            const state = checked ? (isAnswer ? "right" : picked ? "wrong" : "idle") : picked ? "picked" : "idle"
            const box =
              state === "right" ? "min-h-[64px] flex-row items-center gap-3.5 rounded-2xl bg-primary px-4 py-3"
              : state === "wrong" ? "min-h-[64px] flex-row items-center gap-3.5 rounded-2xl border-2 border-foreground bg-muted px-4 py-3"
              : state === "picked" ? "min-h-[64px] flex-row items-center gap-3.5 rounded-2xl border-2 border-primary bg-card px-4 py-3 active:opacity-80"
              : "min-h-[64px] flex-row items-center gap-3.5 rounded-2xl border-2 border-border bg-card px-4 py-3 active:bg-muted"
            return (
              <Pressable
                key={c.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: picked, disabled: checked }}
                accessibilityLabel={`${c.text}${state === "right" ? ", the right answer" : state === "wrong" ? ", wrong" : ""}`}
                disabled={checked}
                onPress={() => onSelect?.(c.id)}
                className={box}
              >
                <View className={state === "right" ? "size-9 items-center justify-center rounded-[14px] bg-primary-foreground" : state === "picked" ? "size-9 items-center justify-center rounded-[14px] bg-primary" : state === "wrong" ? "size-9 items-center justify-center rounded-[14px] bg-foreground" : "size-9 items-center justify-center rounded-[14px] border border-border bg-background"}>
                  {state === "right" ? (
                    <Icon name="check" strokeWidth={3} className="size-5 text-primary" />
                  ) : state === "wrong" ? (
                    <Icon name="x" strokeWidth={3} className="size-5 text-background" />
                  ) : (
                    <Text className={state === "picked" ? "text-[15px] font-bold text-primary-foreground" : "text-[15px] font-bold text-muted-foreground"}>{KEYS[i] ?? i + 1}</Text>
                  )}
                </View>
                <Text className={state === "right" ? "flex-1 text-base font-semibold leading-[22px] text-primary-foreground" : state === "wrong" ? "flex-1 text-base font-medium leading-[22px] text-foreground line-through" : "flex-1 text-base font-medium leading-[22px] text-foreground"}>{c.text}</Text>
              </Pressable>
            )
          })}
        </View>
      </ScrollView>

      {checked ? (
        <View accessibilityLiveRegion="polite" className="rounded-t-3xl border-t border-border bg-card px-5 pb-3 pt-5 shadow-2xl">
          <View className="flex-row items-center gap-3">
            <View className={right ? "size-11 items-center justify-center rounded-full bg-primary" : "size-11 items-center justify-center rounded-full bg-foreground"}>
              <Icon name={right ? "check" : "x"} strokeWidth={3} className={right ? "size-6 text-primary-foreground" : "size-6 text-background"} />
            </View>
            <View className="flex-1">
              <Text accessibilityRole="header" className="text-[22px] font-bold leading-7 text-card-foreground">{right ? "Correct" : "Not quite"}</Text>
              <Text className="text-[13px] font-medium text-muted-foreground">{right ? "Meaning" : "The right answer"}</Text>
            </View>
            {right && reward ? (
              <View className="rounded-full bg-secondary px-3 py-1.5">
                <Text className="text-[13px] font-bold text-secondary-foreground">{reward}</Text>
              </View>
            ) : null}
          </View>
          <Text className="mt-3 text-base leading-6 text-card-foreground">{right ? question.translation : answer?.text}</Text>
          <Pressable accessibilityRole="button" onPress={onContinue} className="mt-4 h-14 items-center justify-center rounded-2xl bg-primary active:opacity-80">
            <Text className="text-[17px] font-bold text-primary-foreground">Continue</Text>
          </Pressable>
        </View>
      ) : (
        <View className="border-t border-border px-5 pb-3 pt-4">
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !selected }} disabled={!selected} onPress={onCheck} className="h-14 items-center justify-center rounded-2xl bg-primary active:opacity-80 disabled:opacity-60">
            <Text className="text-[17px] font-bold text-primary-foreground">Check</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}
