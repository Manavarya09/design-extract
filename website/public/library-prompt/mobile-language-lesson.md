Build a React Native mobile app screen called `LanguageLesson`: "Language lesson".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-language-lesson.json
```

It writes `components/mobile/language-lesson.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

One question of a language lesson: a thick progress bar with the lives left beside it, the sentence set large with a dotted rule under each word and a speaker button, four answers as large lettered cards that show picked, right and wrong after checking, and a feedback panel that rises at the foot with Correct and the meaning, or the right answer, above a Continue button.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the speaker and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `LanguageLesson`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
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
```

Defaults, when a prop is left out:

- `LanguageLesson`: `tag = "New phrase"`, `question = QUESTION`, `progress = 0.45`, `hearts = 4`, `maxHearts = 5`, `checked = false`, `reward = "+10 points"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LanguageLesson question={question} progress={…} hearts={hearts} selected={selected} onSelect={setSelected} checked={checked} onCheck={…} onContinue={…} onClose={…} />
```

## Screen readers and touch

The lesson bar is a progress bar with its value, and the lives read as a count. The answers are a radio group: each reads its text, whether it is picked, and after checking whether it is the right answer or wrong, which is also shown with a tick, a cross and a strike through as well as colour. The feedback panel is announced when it appears. Check is disabled until an answer is picked. Every control is at least 44 points.

## Done when

- The file exports `LanguageLesson` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
