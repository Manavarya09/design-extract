import * as React from "react"

import { CookMode, type CookStep } from "../cook-mode"

const STEPS: CookStep[] = [
  {
    id: "s1",
    title: "Season the ribs",
    text: "Pat the short ribs dry and season every side with salt and pepper.",
    ingredients: [
      { id: "ribs", amount: "1.2 kg", name: "Bone-in short ribs" },
      { id: "salt", amount: "2 tsp", name: "Flaky sea salt" },
      { id: "pepper", amount: "1 tsp", name: "Black pepper, cracked" },
    ],
  },
  {
    id: "s2",
    title: "Sear the ribs",
    text: "Sear the ribs in hot oil, two at a time, until deep brown on every side.",
    ingredients: [
      { id: "oil", amount: "2 tbsp", name: "Rapeseed oil" },
      { id: "ribs2", amount: "1.2 kg", name: "Seasoned short ribs" },
      { id: "tongs", amount: "1 pair", name: "Long tongs" },
    ],
    timer: { label: "Sear each batch", seconds: 480 },
    tip: "Leave them alone. They lift easily once they have browned.",
  },
  {
    id: "s3",
    title: "Soften the vegetables",
    text: "Lower the heat. Add the onion, carrot and celery and cook until soft and golden.",
    ingredients: [
      { id: "onion", amount: "1 large", name: "Brown onion, diced" },
      { id: "carrot", amount: "2", name: "Carrots, diced" },
      { id: "celery", amount: "2 sticks", name: "Celery, diced" },
      { id: "garlic", amount: "4 cloves", name: "Garlic, crushed" },
    ],
    timer: { label: "Soften", seconds: 600 },
  },
  {
    id: "s4",
    title: "Deglaze",
    text: "Stir in the tomato paste for a minute, then pour in the wine and scrape up the brown bits.",
    ingredients: [
      { id: "paste", amount: "2 tbsp", name: "Tomato paste" },
      { id: "wine", amount: "300 ml", name: "Red wine" },
    ],
    timer: { label: "Reduce by half", seconds: 300 },
  },
  {
    id: "s5",
    title: "Braise",
    text: "Return the ribs with the stock and thyme, cover and braise in the oven at 160°C.",
    ingredients: [
      { id: "stock", amount: "500 ml", name: "Beef stock" },
      { id: "thyme", amount: "4 sprigs", name: "Thyme" },
      { id: "bay", amount: "2", name: "Bay leaves" },
    ],
    timer: { label: "In the oven", seconds: 10800 },
    tip: "The meat is ready when it slides off the bone.",
  },
  {
    id: "s6",
    title: "Rest and serve",
    text: "Lift out the ribs, skim the sauce and spoon it over. Serve with mash or polenta.",
  },
]

export default function CookModeDemo() {
  const [step, setStep] = React.useState(1)
  const [checked, setChecked] = React.useState<string[]>(["oil"])
  const [remaining, setRemaining] = React.useState(252)
  const [running, setRunning] = React.useState(false)

  // The timer counts down once a second while it runs.
  React.useEffect(() => {
    if (!running) return
    const t = setInterval(() => setRemaining((r) => (r > 0 ? r - 1 : 0)), 1000)
    return () => clearInterval(t)
  }, [running])

  const go = (i: number) => {
    setStep(i)
    setRunning(false)
    setRemaining(STEPS[i]?.timer?.seconds ?? 0)
  }

  return (
    <CookMode
      steps={STEPS}
      step={step}
      onStepChange={go}
      checked={checked}
      onToggleIngredient={(id) => setChecked(checked.includes(id) ? checked.filter((c) => c !== id) : [...checked, id])}
      remaining={remaining}
      running={running}
      onStart={() => setRunning(true)}
      onPause={() => setRunning(false)}
      onReset={() => {
        setRunning(false)
        setRemaining(STEPS[step]?.timer?.seconds ?? 0)
      }}
    />
  )
}
