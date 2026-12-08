Build a React UI component called `OnboardingSteps`: "Onboarding steps".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/onboarding-steps.json
```

It writes `components/designlang/onboarding-steps.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A multi-step set-up screen: a vertical progress rail with done, current and upcoming steps (a compact "Step 2 of 4" bar on small screens), a panel holding each step's own form, Back, Continue and an optional Skip, and a summary of the earlier steps with Edit links on the last one. The step can be controlled or uncontrolled; a labelled field and a switch come with it for the forms.

## How it works

The step can be controlled or left to the component.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `OnboardingSteps`, `OnboardingField`, `OnboardingSwitch`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type OnboardingStep = {
  id: string
  title: string
  /** A few words under the title in the rail. */
  hint?: string
  /** A sentence under the heading of the panel. */
  description?: string
  content: React.ReactNode
  /** What the summary on the last step says about this step. */
  summary?: React.ReactNode
  /** Adds "Skip for now" beside Continue. */
  optional?: boolean
  /** Set false to hold Continue until the step is filled in. */
  canContinue?: boolean
}

export type OnboardingStepsProps = {
  steps: OnboardingStep[]
  /** The current step, by index. Leave out to let the component keep it. */
  step?: number
  defaultStep?: number
  onStepChange?: (step: number) => void
  /** Called from the last step. A promise keeps the button busy until it settles. */
  onComplete?: () => void | Promise<void>
  brand?: string
  title?: string
  note?: string
  continueLabel?: string
  completeLabel?: string
  summaryTitle?: string
  className?: string
}

export type OnboardingFieldProps = Omit<React.ComponentProps<"input">, "id"> & {
  label: string
  hint?: string
}

export type OnboardingSwitchProps = {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** The accessible name, when there is no visible label tied to it. */
  label: string
  className?: string
}
```

Defaults, when a prop is left out:

- `OnboardingSteps`: `defaultStep = 0`, `brand = "Harbor"`, `title = "Set up your clinic"`, `note = "About four minutes. Everything here can be changed later in Settings."`, `continueLabel = "Continue"`, `completeLabel = "Finish set-up"`, `summaryTitle = "Check what you have set up"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<OnboardingSteps defaultStep={1} title={…} onStepChange={…} onComplete={…} steps={[ { id: "clinic", title: "Clinic details", hint: "Name, address, visit length", description: "Patients see these on your booking page a…>
<OnboardingField label="Clinic name" autoComplete="organization" value={clinic.name} onChange={…} className="sm:col-span-2" />
<OnboardingField label="Phone" type="tel" autoComplete="tel" value={clinic.phone} onChange={…} hint="Shown to patients who need to call." />
<OnboardingSwitch checked={day.open} onCheckedChange={…} label={…} />
<OnboardingSwitch checked={waitingList} onCheckedChange={setWaitingList} label="Offer the waiting list when a day is full" className="mt-0.5" />
```

## Keyboard and screen readers

The rail is a navigation list of buttons; the current one carries aria-current="step", each says done, current or not started, and steps not yet reached are disabled. The small-screen bar is a progressbar with a spoken "Step 2 of 4" value. After Back or Continue, focus moves to the new step's heading so it is read out. The switch follows the WAI-ARIA switch pattern and works with Space and Enter.

## Done when

- The file exports `OnboardingSteps`, `OnboardingField`, `OnboardingSwitch` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
