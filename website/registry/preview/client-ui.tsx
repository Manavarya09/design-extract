// The script for the UI components' preview pages. Kept apart from the
// sections' script so a section page does not download Radix.

import { hydrateRoot } from "react-dom/client"

import { LiveRoot } from "./live"

import { uiDemos } from "./ui-demos"

const slug = document.documentElement.dataset.slug || ""
const root = document.getElementById("root")
if (root && uiDemos[slug]) hydrateRoot(root, <LiveRoot slug={slug} component={document.documentElement.dataset.component || ""}>{uiDemos[slug]}</LiveRoot>)
