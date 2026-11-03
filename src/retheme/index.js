// designlang retheme: put a repo's app in another site's design system.
//
//   import { planRetheme, readRepoDir, themeFromSnapshot } from 'designlang/retheme'
//
// The free CLI (`designlang retheme <url> --dir .`) plans and writes the
// token, theme and font-stack changes locally. The hosted run adds free font
// alternatives, verification renders, the brand match score and a draft PR.

export { planRetheme, normalizeOptions, publicTheme, unmappedTokens, lineDelta, DEFAULT_OPTIONS, PLAN_VERSION } from './plan.js';
export { detectStack, keyRoutes } from './detect.js';
export { themeFromSnapshot, SHADCN_MAP, SHADCN_VARS, ROLES } from './theme.js';
export { readRepoDir, writeChanges, safeRelPath, isTextPath, LIMITS, SKIP_DIR } from './files.js';
export { basicFontResolver, fontPlan } from './rewrite-fonts.js';
export { currentColors } from './cleanup.js';
export { roleFromName } from './roles.js';
export { formatLike, toHex, oklchString, colorFormat } from './color.js';
export { parseBlocks, themeDecls } from './css.js';
