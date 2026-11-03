// The downloadable repo: a Vite + React + Tailwind v4 starter with the kit in
// src/components/ui, a Storybook, and the measured fidelity report.
// Pure: returns { path: text }. zip.js turns it into a ZIP.

import { KIND_ORDER, KINDS } from './defs.js';
import { componentTsx, storyTsx } from './tw.js';
import { cleanVars } from './preview.js';

export const slugOf = (host) => String(host || 'site').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'site';

/** Tailwind v4 theme: every token as a theme variable, always emitted. */
export function globalsCss(vars) {
  const lines = cleanVars(vars).map((v) => `  ${v.name}: ${v.value};`);
  return `@import "tailwindcss";\n\n/* Tokens measured from the source site, as Tailwind v4 theme variables.\n   "static" keeps all of them in the output even when a class does not use one yet. */\n@theme static {\n${lines.join('\n')}\n}\n\nbody {\n  background-color: var(--color-background);\n  color: var(--color-foreground);\n  font-family: var(--font-body, ui-sans-serif, system-ui, sans-serif);\n}\n`;
}

/** The same tokens for tools that read a Tailwind config (v3, editor plugins). */
export function tailwindConfigTs(vars) {
  const list = cleanVars(vars);
  const colors = list.filter((v) => v.name.startsWith('--color-')).map((v) => `        ${JSON.stringify(v.name.slice(8))}: "var(${v.name})",`);
  const radius = list.filter((v) => v.name.startsWith('--radius-')).map((v) => `        ${JSON.stringify(v.name.slice(9))}: "var(${v.name})",`);
  const fonts = list.filter((v) => /^--font-(heading|body|mono)$/.test(v.name)).map((v) => `        ${JSON.stringify(v.name.slice(7))}: ["var(${v.name})"],`);
  return `import type { Config } from "tailwindcss"\n\n// Tailwind v4 reads src/styles/globals.css (@theme). This file mirrors it for\n// tooling that still looks for a config.\nexport default {\n  content: ["./index.html", "./src/**/*.{ts,tsx}"],\n  theme: {\n    extend: {\n      colors: {\n${colors.join('\n')}\n      },\n      borderRadius: {\n${radius.join('\n')}\n      },\n      fontFamily: {\n${fonts.join('\n')}\n      },\n    },\n  },\n} satisfies Config\n`;
}

const PKG = (slug) => ({
  name: `${slug}-kit`,
  private: true,
  version: '0.1.0',
  type: 'module',
  scripts: {
    dev: 'vite',
    build: 'tsc --noEmit && vite build',
    preview: 'vite preview',
    storybook: 'storybook dev -p 6006',
    'build-storybook': 'storybook build',
  },
  dependencies: {
    'class-variance-authority': '^0.7.1',
    clsx: '^2.1.1',
    react: '^19.0.0',
    'react-dom': '^19.0.0',
    'tailwind-merge': '^3.3.0',
  },
  devDependencies: {
    '@storybook/react-vite': '^9.1.0',
    '@tailwindcss/vite': '^4.1.0',
    '@types/node': '^22.0.0',
    '@types/react': '^19.0.0',
    '@types/react-dom': '^19.0.0',
    '@vitejs/plugin-react': '^5.0.0',
    storybook: '^9.1.0',
    tailwindcss: '^4.1.0',
    typescript: '^5.6.0',
    vite: '^7.0.0',
  },
});

const APP = `import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Hero } from "@/components/ui/hero"
import { Input } from "@/components/ui/input"
import { Nav } from "@/components/ui/nav"
import { Section, SectionItem } from "@/components/ui/section"

export default function App() {
  return (
    <div>
      <Nav
        brand="Brand"
        links={[{ label: "Product", href: "#" }, { label: "Pricing", href: "#" }, { label: "Docs", href: "#" }]}
        action={{ label: "Sign in", href: "#" }}
      />
      <Hero eyebrow="Introducing" title="A headline that states the point" description="One supporting sentence that says who it is for.">
        <Button>Get started</Button>
        <Button variant="outline">Learn more</Button>
      </Hero>
      <Section title="Why teams choose it" description="Three reasons, in plain words.">
        <SectionItem title="Fast">Short supporting text.</SectionItem>
        <SectionItem title="Clear">Short supporting text.</SectionItem>
        <SectionItem title="Yours">Short supporting text.</SectionItem>
      </Section>
      <div className="mx-auto flex max-w-xl flex-col gap-6 p-8">
        <Card>
          <CardHeader>
            <CardTitle>Card title</CardTitle>
            <CardDescription>A short description of what this card is about.</CardDescription>
          </CardHeader>
          <CardContent>
            <Input placeholder="you@example.com" />
          </CardContent>
          <CardFooter>
            <Button>Continue</Button>
            <Badge className="ml-3">New</Badge>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
`;

function readme({ host, overall, components, model, costUsd, createdAt }) {
  const rows = KIND_ORDER.map((k) => {
    const c = components[k];
    return `| ${KINDS[k].label} | ${c?.verified ? `${c.score} / 100` : 'not compared'} | ${c?.verified ? `${c.subscores.pixel} / ${c.subscores.perceptual} / ${c.subscores.geometry}` : '-'} | ${c?.winner || '-'} |`;
  }).join('\n');
  return `# ${host} UI kit

React components in the shadcn style (class-variance-authority, \`cn\`, forwardRef), Tailwind v4 theme tokens and a Storybook, generated by designlang from a saved snapshot of ${host}.

\`\`\`sh
npm install
npm run dev          # the gallery page
npm run storybook    # Storybook on :6006
npm run build        # type-check and build
\`\`\`

## Measured fidelity

Each component was rendered in headless Chromium with no network, screenshotted, and compared with a crop of the real element: pixel difference, perceptual colour difference and size. The overall number is ${overall == null ? 'not available' : `**${overall} / 100**`}. Scores are for those renders, on ${createdAt.slice(0, 10)}, at a 1440 px viewport.

| Component | Score | Pixel / perceptual / size | Chosen from |
|---|---|---|---|
${rows}

How to read it: the render uses the source's own text but not its web fonts (it has no network), so text edges always differ a little. A component marked "not compared" was not found on the page; it is built from the tokens and nothing was measured. The full report is in \`designlang-kit.json\`.

## Notes

- Every style is one Tailwind class. Where a short utility means exactly the same thing it is used (\`bg-primary\`); every other declaration is an arbitrary property such as \`[letter-spacing:0.02em]\`, so nothing was rounded or dropped on the way to code.
- Tokens live in \`src/styles/globals.css\` (\`@theme static\`). \`tailwind.config.ts\` mirrors them for tools that read a config.
- Generated by ${model}${costUsd != null ? ` for about $${costUsd.toFixed(3)} of model use` : ''}. Fonts are named, not bundled: add the font files you are licensed to use.
`;
}

/** @param kit { host, vars, components, overall, model, costUsd, createdAt } */
export function buildRepoFiles(kit) {
  const slug = slugOf(kit.host);
  const files = {};
  files['package.json'] = `${JSON.stringify(PKG(slug), null, 2)}\n`;
  files['index.html'] = `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>${slug} kit</title>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`;
  files['vite.config.ts'] = `import { fileURLToPath, URL } from "node:url"\nimport { defineConfig } from "vite"\nimport react from "@vitejs/plugin-react"\nimport tailwindcss from "@tailwindcss/vite"\n\nexport default defineConfig({\n  plugins: [react(), tailwindcss()],\n  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },\n})\n`;
  files['tsconfig.json'] = `${JSON.stringify({
    compilerOptions: {
      target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx',
      strict: true, noEmit: true, skipLibCheck: true, isolatedModules: true, types: ['vite/client'], baseUrl: '.', paths: { '@/*': ['./src/*'] },
    },
    include: ['src', '.storybook', 'vite.config.ts', 'tailwind.config.ts'],
  }, null, 2)}\n`;
  files['components.json'] = `${JSON.stringify({ $schema: 'https://ui.shadcn.com/schema.json', style: 'default', rsc: false, tsx: true, tailwind: { config: 'tailwind.config.ts', css: 'src/styles/globals.css', baseColor: 'neutral', cssVariables: true }, aliases: { components: '@/components', utils: '@/lib/utils', ui: '@/components/ui' } }, null, 2)}\n`;
  files['tailwind.config.ts'] = tailwindConfigTs(kit.vars);
  files['src/styles/globals.css'] = globalsCss(kit.vars);
  files['src/lib/utils.ts'] = `import { clsx, type ClassValue } from "clsx"\nimport { twMerge } from "tailwind-merge"\n\nexport function cn(...inputs: ClassValue[]) {\n  return twMerge(clsx(inputs))\n}\n`;
  files['src/main.tsx'] = `import { StrictMode } from "react"\nimport { createRoot } from "react-dom/client"\nimport App from "./App"\nimport "./styles/globals.css"\n\ncreateRoot(document.getElementById("root")!).render(\n  <StrictMode>\n    <App />\n  </StrictMode>\n)\n`;
  files['src/App.tsx'] = APP;
  files['.storybook/main.ts'] = `import type { StorybookConfig } from "@storybook/react-vite"\n\nconst config: StorybookConfig = {\n  stories: ["../src/**/*.stories.@(ts|tsx)"],\n  framework: "@storybook/react-vite",\n}\nexport default config\n`;
  files['.storybook/preview.ts'] = `import type { Preview } from "@storybook/react-vite"\nimport "../src/styles/globals.css"\n\nconst preview: Preview = { parameters: { layout: "centered" } }\nexport default preview\n`;
  files['.gitignore'] = 'node_modules\ndist\nstorybook-static\n';
  for (const kind of KIND_ORDER) {
    const def = kit.components[kind]?.def;
    if (!def) continue;
    files[`src/components/ui/${kind}.tsx`] = componentTsx(kind, def);
    files[`src/components/ui/${kind}.stories.tsx`] = storyTsx(kind, def);
  }
  files['designlang-kit.json'] = `${JSON.stringify({
    generator: 'designlang verified clone', host: kit.host, createdAt: kit.createdAt, model: kit.model, overall: kit.overall,
    components: Object.fromEntries(KIND_ORDER.map((k) => {
      const c = kit.components[k];
      return [k, c && { verified: c.verified, score: c.score, subscores: c.subscores, winner: c.winner, samples: c.samples?.map(({ id, variant, score, pixel, perceptual, geometry, changedPct, size }) => ({ id, variant, score, pixel, perceptual, geometry, changedPct, size })) }];
    })),
  }, null, 2)}\n`;
  files['README.md'] = readme(kit);
  return { slug, files };
}
