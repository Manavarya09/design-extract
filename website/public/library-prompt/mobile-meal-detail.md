Build a React Native mobile app screen called `MealDetail`: "Meal detail".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-meal-detail.json
```

It writes `components/mobile/meal-detail.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A dish in a food ordering app: a round photograph of the bowl lifted off an accent panel with a shadow, the name set large with its price, rating, calories and time in one strip, a size choice, extras as pills that tick on, the macros as one segmented bar, and a bottom bar with a quantity stepper and an Add to bag button that carries the running total.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the drawn plate and the icons in ./lib/icons. The dish shows a photograph when it is given one, and a drawing when not.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `MealDetail`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MealSize = { id: string; label: string; /** Added to the base price. */ extra: number; detail: string }

export type MealExtra = { id: string; label: string; price: number }

export type MealMacro = { label: string; grams: number }

export type MealDetailProps = {
  name?: string
  /** The kitchen it comes from. */
  kitchen?: string
  description?: string
  /** The address of the dish's photograph, seen from above. */
  image?: string
  imageLabel?: string
  rating?: number
  reviews?: number
  calories?: number
  minutes?: number
  price?: number
  currency?: string
  sizes?: MealSize[]
  size?: string
  onSizeChange?: (id: string) => void
  extras?: MealExtra[]
  /** Ids of the extras picked. */
  picked?: string[]
  onToggleExtra?: (id: string) => void
  /** Protein, carbohydrate and fat, in that order. */
  macros?: MealMacro[]
  quantity?: number
  onQuantityChange?: (n: number) => void
  liked?: boolean
  onLike?: () => void
  onAdd?: () => void
  onBack?: () => void
}
```

Defaults, when a prop is left out:

- `MealDetail`: `name = "Green harvest bowl"`, `kitchen = "Tallgrass Bowls"`, `rating = 4.8`, `reviews = 212`, `calories = 540`, `minutes = 15`, `price = 11.5`, `currency = "$"`, `sizes = SIZES`, `size = "regular"`, `extras = EXTRAS`, `picked = []`, `macros = MACROS`, `quantity = 1`, `liked = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MealDetail image={…} imageLabel={…} size={size} onSizeChange={setSize} picked={picked} onToggleExtra={…} quantity={quantity} onQuantityChange={setQuantity} liked={liked} onLike={…} // Adding resets the choices, as th…>
```

## Screen readers and touch

The photograph is described, and with none a drawn bowl is named instead. Sizes are radio buttons and extras are checkboxes; each reads its price. The macro bar is an image whose label gives the grams, which are also written out. The stepper's buttons are named and the quantity is announced, and the add button reads the total. Every control is at least 44 points.

## Done when

- The file exports `MealDetail` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
