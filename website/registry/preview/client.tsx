import { hydrateRoot } from "react-dom/client"

import { LiveRoot } from "./live"

import { demos } from "./demos"

const slug = document.documentElement.dataset.slug || ""
const root = document.getElementById("root")
if (root && demos[slug]) hydrateRoot(root, <LiveRoot slug={slug} component={document.documentElement.dataset.component || ""}>{demos[slug]}</LiveRoot>)
