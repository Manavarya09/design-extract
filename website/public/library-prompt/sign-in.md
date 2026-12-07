Build a React UI component called `SignIn`: "Sign in".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A whole sign-in screen: email, password with show and hide, keep me signed in, a submit button with a loading state and an optional single sign-on button, beside a panel with a drawn day list and one customer quote. The panel can sit on either side; on small screens only the quote stays, below the form.

## How it works

A whole sign-in screen: the form on one side, and a panel with a drawn day list and one customer quote on the other. Errors are announced and tied to their fields; the submit button keeps its width while it waits.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SignInValues = { email: string; password: string; remember: boolean }

export type SignInErrors = { email?: string; password?: string; form?: string }

export type SignInQuote = {
  text: string
  name: string
  role: string
  initials?: string
}

export type SignInVisit = {
  time: string
  patient: string
  detail: string
  state?: "confirmed" | "arrived" | "waiting"
}

export type SignInProps = {
  brand?: string
  title?: string
  description?: string
  defaultEmail?: string
  defaultRemember?: boolean
  /** Return errors (or a promise of them) to show them; return nothing on success. */
  onSubmit?: (values: SignInValues) => void | SignInErrors | Promise<void | SignInErrors>
  /** Shows the single sign-on button when set. */
  onSingleSignOn?: () => void
  singleSignOnLabel?: string
  forgotHref?: string
  signUpHref?: string
  /** Errors from the server, shown as if the form had just been sent. */
  errors?: SignInErrors
  /** A line for the live region after a successful sign-in. */
  status?: string
  quote?: SignInQuote
  /** The drawn day list on the panel. */
  visits?: SignInVisit[]
  visitsTitle?: string
  /** Replaces the drawn visual. */
  visual?: React.ReactNode
  /** Which side the panel sits on at desktop widths. */
  panelSide?: "left" | "right"
  className?: string
}
```

## Keyboard and screen readers

Every field has a visible label. Errors are announced as alerts, linked to their field with aria-describedby and aria-invalid, and focus moves to the first field that needs fixing. The show password button is labelled and reachable by Tab; the submit button reports busy while it waits. The drawn day list is hidden from screen readers and replaced by one sentence.

## Done when

- The file exports `SignIn` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
