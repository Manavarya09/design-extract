Build a React UI component called `OnboardingSteps`: "Onboarding steps".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A multi-step set-up screen: a vertical progress rail with done, current and upcoming steps (a compact "Step 2 of 4" bar on small screens), a panel holding each step's own form, Back, Continue and an optional Skip, and a summary of the earlier steps with Edit links on the last one. The step can be controlled or uncontrolled; a labelled field and a switch come with it for the forms.

## How it works

A multi-step set-up screen: a progress rail (a compact "Step 2 of 4" bar on small screens), a panel that holds each step's own form, Back and Continue, and a summary of every earlier step on the last one. The step can be controlled or left to the component.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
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

## Keyboard and screen readers

The rail is a navigation list of buttons; the current one carries aria-current="step", each says done, current or not started, and steps not yet reached are disabled. The small-screen bar is a progressbar with a spoken "Step 2 of 4" value. After Back or Continue, focus moves to the new step's heading so it is read out. The switch follows the WAI-ARIA switch pattern and works with Space and Enter.

## Done when

- The file exports `OnboardingSteps` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
