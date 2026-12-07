import { renderToString } from "react-dom/server"

import { demos } from "./demos"
import { uiDemos } from "./ui-demos"

const pages = { ...demos, ...uiDemos }

export const slugs = Object.keys(pages)
export const uiSlugs = Object.keys(uiDemos)
export const render = (slug: string) => renderToString(<>{pages[slug]}</>)
