import { hydrateRoot } from "react-dom/client"

import { demos } from "./demos"

const slug = document.documentElement.dataset.slug || ""
const root = document.getElementById("root")
if (root && demos[slug]) hydrateRoot(root, <>{demos[slug]}</>)
