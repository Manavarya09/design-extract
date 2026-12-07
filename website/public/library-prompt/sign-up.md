Build a React UI component called `SignUp`: "Sign up".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A whole sign-up screen: name, work email, clinic name, a password with a live strength meter and the rules it checks, a terms box and a submit button with a loading state. Beside the form sit a short list of what happens next and a drawn preview of the booking page, which takes the clinic name as it is typed.

## How it works

A whole sign-up screen: the form with a live password strength meter and the rules it checks, beside a short list of what happens next and a drawn preview of the booking page, which takes the clinic name as it is typed.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SignUpValues = {
  name: string
  email: string
  clinic: string
  password: string
  terms: boolean
}

export type SignUpErrors = Partial<Record<keyof SignUpValues | "form", string>>

export type PasswordRule = { label: string; test: (password: string) => boolean }

export type SignUpProps = {
  brand?: string
  title?: string
  description?: string
  defaultValues?: Partial<SignUpValues>
  /** Return errors (or a promise of them) to show them; return nothing on success. */
  onSubmit?: (values: SignUpValues) => void | SignUpErrors | Promise<void | SignUpErrors>
  submitLabel?: string
  /** The checks the meter counts. */
  rules?: PasswordRule[]
  /** How many rules a password must meet before the form will send. */
  minimumRules?: number
  termsHref?: string
  privacyHref?: string
  signInHref?: string
  /** The address the booking page will live under, without the clinic part. */
  pageHost?: string
  nextTitle?: string
  next?: { title: string; detail: string }[]
  /** A line for the live region after the account is made. */
  status?: string
  className?: string
}
```

## Keyboard and screen readers

Every field has a visible label. The strength meter is a meter with a spoken value, each rule says whether it is met, and the rules are linked to the password field. Errors are announced as alerts, tied to their field with aria-describedby and aria-invalid, and focus moves to the first field that needs fixing. The drawn preview is hidden from screen readers and replaced by one sentence.

## Done when

- The file exports `SignUp` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
