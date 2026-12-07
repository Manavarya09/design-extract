// The cn() helper as shadcn/ui ships it (MIT, https://github.com/shadcn-ui/ui).
// The previews use this copy; an installed section uses the project's own
// lib/utils, which the shadcn CLI adds.
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
