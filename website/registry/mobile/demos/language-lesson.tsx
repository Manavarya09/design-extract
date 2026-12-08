import * as React from "react"

import { LanguageLesson, type LanguageLessonQuestion } from "../language-lesson"

const QUESTIONS: LanguageLessonQuestion[] = [
  {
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
  },
  {
    id: "q2",
    instruction: "Pick the meaning",
    sentence: "Queria um café sem açúcar, por favor.",
    choices: [
      { id: "a", text: "A coffee with milk, thank you." },
      { id: "b", text: "Is there sugar in the coffee?" },
      { id: "c", text: "I would like a coffee without sugar, please." },
      { id: "d", text: "Two coffees and a cake, please." },
    ],
    answer: "c",
    translation: "I would like a coffee without sugar, please.",
  },
  {
    id: "q3",
    instruction: "Pick the meaning",
    sentence: "Onde fica a praia mais perto?",
    choices: [
      { id: "a", text: "When does the beach open?" },
      { id: "b", text: "Where is the nearest beach?" },
      { id: "c", text: "Is the beach far from here?" },
      { id: "d", text: "Which bus goes to the beach?" },
    ],
    answer: "b",
    translation: "Where is the nearest beach?",
  },
]

// Opens on the first question already answered, so the feedback panel shows; Continue moves on and loops round.
export default function LanguageLessonDemo() {
  const [index, setIndex] = React.useState(0)
  const [selected, setSelected] = React.useState<string | undefined>("a")
  const [checked, setChecked] = React.useState(true)
  const [hearts, setHearts] = React.useState(4)
  const [done, setDone] = React.useState(5)
  const question = QUESTIONS[index]

  return (
    <LanguageLesson
      question={question}
      progress={done / 12}
      hearts={hearts}
      selected={selected}
      onSelect={setSelected}
      checked={checked}
      onCheck={() => {
        setChecked(true)
        if (selected === question.answer) setDone((n) => Math.min(12, n + 1))
        else setHearts((h) => Math.max(0, h - 1))
      }}
      onContinue={() => {
        setIndex((i) => (i + 1) % QUESTIONS.length)
        setSelected(undefined)
        setChecked(false)
      }}
      onClose={() => {
        setHearts(4)
        setDone(5)
      }}
    />
  )
}
