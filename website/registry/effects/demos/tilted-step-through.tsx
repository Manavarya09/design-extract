import * as React from "react"

import { photo } from "../../preview/photos"
import { TiltedStepThrough, type TiltedStep, type TiltedStepThroughProps } from "../tilted-step-through"

// The cards are decoration beside the statement, so the pictures have no alt.
const shot = (name: string, at = "center") => (
  <img
    src={photo(name, true)}
    alt=""
    className="size-full object-cover"
    style={{ objectPosition: at }}
    loading="lazy"
    decoding="async"
    draggable={false}
  />
)

// The clinic's steps, each with a large and a small photograph.
const STEPS: TiltedStep[] = [
  { title: "Patients book online.", body: "They pick a free slot from your own diary, at any hour, without ringing the desk.", art: [shot("latte", "22% center"), shot("strawberries")] },
  { title: "A reminder goes out.", body: "A text the day before. One tap confirms the visit or gives the slot back.", art: [shot("canoe"), shot("leaves")] },
  { title: "The waiting list fills the gap.", body: "When a slot comes free, the next person waiting is offered it straight away.", art: [shot("lake-dock"), shot("terrarium")] },
  { title: "The day runs to time.", body: "The front desk sees who is due, who has arrived and who is running late.", art: [shot("mountain-lake"), shot("salad-bowl")] },
]

export default function Demo({ thumb, ...props }: TiltedStepThroughProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] w-full place-items-center overflow-hidden px-6">
        <TiltedStepThrough {...props} items={STEPS} interval={Math.min(props.interval || 2.6, 2.6)} label="How Harbor works" />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="w-full max-w-5xl">
        <TiltedStepThrough {...props} items={STEPS} label="How Harbor works" />
        <p className="mt-10 text-sm text-muted-foreground">
          It moves on by itself. Hover it to hold a step, or use the arrows.
        </p>
      </div>
    </div>
  )
}
