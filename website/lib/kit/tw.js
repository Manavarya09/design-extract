// Definitions -> Tailwind classes -> shadcn-style React (and Storybook stories).
//
// Every declaration becomes exactly one class. Where a short Tailwind utility
// means exactly the same thing it is used (bg-primary, flex, rounded-[8px]);
// everything else is an arbitrary property such as [letter-spacing:0.02em], so
// no declaration is ever lost or approximated on the way to the code.

import { KINDS, kebab } from './defs.js';

const KEYWORD = {
  'display': { 'flex': 'flex', 'inline-flex': 'inline-flex', 'grid': 'grid', 'block': 'block', 'inline-block': 'inline-block', 'inline': 'inline' },
  'position': { relative: 'relative', sticky: 'sticky', static: 'static' },
  'text-align': { left: 'text-left', center: 'text-center', right: 'text-right' },
  'white-space': { nowrap: 'whitespace-nowrap', normal: 'whitespace-normal' },
  'overflow': { hidden: 'overflow-hidden', visible: 'overflow-visible' },
  'text-transform': { uppercase: 'uppercase', lowercase: 'lowercase', capitalize: 'capitalize', none: 'normal-case' },
  'cursor': { pointer: 'cursor-pointer', 'not-allowed': 'cursor-not-allowed', default: 'cursor-default', text: 'cursor-text' },
  'pointer-events': { none: 'pointer-events-none', auto: 'pointer-events-auto' },
  'flex-direction': { column: 'flex-col', row: 'flex-row' },
  'flex-wrap': { wrap: 'flex-wrap', nowrap: 'flex-nowrap' },
  'text-decoration-line': { underline: 'underline', none: 'no-underline', 'line-through': 'line-through' },
};
const COLOR_PREFIX = { 'background-color': 'bg', 'color': 'text', 'border-color': 'border' };

/** One Tailwind class for one declaration. `variant` is '', 'hover:', 'focus-visible:' or 'disabled:'. */
export function declClass(prop, value, variant = '') {
  const kw = KEYWORD[prop]?.[value];
  if (kw) return `${variant}${kw}`;
  const cv = /^var\(--color-([a-z0-9-]+)\)$/.exec(value);
  if (cv && COLOR_PREFIX[prop]) return `${variant}${COLOR_PREFIX[prop]}-${cv[1]}`;
  if (prop === 'border-radius' && /^\d+(\.\d+)?px$/.test(value)) return `${variant}rounded-[${value}]`;
  return `${variant}[${prop}:${value.replace(/ /g, '_')}]`;
}

export function declClasses(decl, variant = '') {
  return Object.entries(decl || {}).map(([p, v]) => declClass(p, v, variant));
}

const STATE_PREFIX = { hover: 'hover:', focus: 'focus-visible:', disabled: 'disabled:' };

/** Classes for a styled block: its style, then hover, focus and disabled. */
export function styledClasses(styled, states = ['hover', 'focus', 'disabled']) {
  const out = declClasses(styled?.style);
  for (const s of states) out.push(...declClasses(styled?.[s], STATE_PREFIX[s]));
  return out;
}

// ── code ─────────────────────────────────────────────────────

const q = (s) => JSON.stringify(s);
const pascal = (s) => s.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());

function arr(list, pad) {
  if (!list.length) return '""';
  return `[\n${list.map((c) => `${pad}  ${q(c)},`).join('\n')}\n${pad}]`;
}

function cvaMap(map, pad, states) {
  const keys = Object.keys(map || {});
  if (!keys.length) return null;
  return `{\n${keys.map((k) => `${pad}  ${/^[a-z]\w*$/.test(k) ? k : q(k)}: ${arr(styledClasses(map[k], states), `${pad}  `)},`).join('\n')}\n${pad}}`;
}

const HEAD = 'import * as React from "react"\nimport { cn } from "@/lib/utils"\n';
const CVA = 'import { cva, type VariantProps } from "class-variance-authority"\n';

function cvaComponent(kind, def, { tag, props, element }) {
  const Name = pascal(kind);
  const variants = cvaMap(def.variants, '    ', ['hover', 'focus', 'disabled']);
  const sizes = cvaMap(def.sizes, '    ', []);
  const lines = [];
  if (variants) lines.push(`    variant: ${variants},`);
  if (sizes) lines.push(`    size: ${sizes},`);
  const defaults = [def.defaultVariant && variants ? `variant: ${q(def.defaultVariant)}` : null, def.defaultSize && sizes ? `size: ${q(def.defaultSize)}` : null].filter(Boolean);
  const call = `const ${kind}Variants = cva(\n  ${arr(styledClasses(def), '  ')},\n  {\n    variants: {\n${lines.join('\n')}\n    },\n    defaultVariants: { ${defaults.join(', ')} },\n  }\n)\n`;
  const pick = [variants ? 'variant' : null, sizes ? 'size' : null].filter(Boolean);
  return `${HEAD}${CVA}\n${call}\nexport interface ${Name}Props\n  extends React.${props}<${tag}>,\n    VariantProps<typeof ${kind}Variants> {}\n\nconst ${Name} = React.forwardRef<${tag}, ${Name}Props>(\n  ({ className, ${pick.join(', ')}${pick.length ? ', ' : ''}...props }, ref) => (\n    ${element.replace('{CLASS}', `cn(${kind}Variants({ ${pick.join(', ')}${pick.length ? ', ' : ''}className }))`)}\n  )\n)\n${Name}.displayName = ${q(Name)}\n\nexport { ${Name}, ${kind}Variants }\n`;
}

function partClasses(def, name) {
  return styledClasses(def.parts?.[name], ['hover', 'focus']);
}

const cnArr = (list) => (list.length ? `cn(${list.map(q).join(', ')}, className)` : 'cn(className)');

function forwardPart(Name, tag, htmlType, classes) {
  return `const ${Name} = React.forwardRef<${htmlType}, React.HTMLAttributes<${htmlType}>>(\n  ({ className, ...props }, ref) => (\n    <${tag} ref={ref} className={${cnArr(classes)}} {...props} />\n  )\n)\n${Name}.displayName = ${q(Name)}\n`;
}

/** The React source of one component file (shadcn style). */
export function componentTsx(kind, def) {
  switch (kind) {
    case 'button':
      return cvaComponent('button', def, { tag: 'HTMLButtonElement', props: 'ButtonHTMLAttributes', element: '<button className={{CLASS}} ref={ref} {...props} />' });
    case 'badge':
      return cvaComponent('badge', def, { tag: 'HTMLSpanElement', props: 'HTMLAttributes', element: '<span className={{CLASS}} ref={ref} {...props} />' });
    case 'input':
      return `${HEAD}\nexport type InputProps = React.InputHTMLAttributes<HTMLInputElement>\n\nconst Input = React.forwardRef<HTMLInputElement, InputProps>(\n  ({ className, type, ...props }, ref) => (\n    <input\n      type={type}\n      className={${cnArr(styledClasses(def))}}\n      ref={ref}\n      {...props}\n    />\n  )\n)\nInput.displayName = "Input"\n\nexport { Input }\n`;
    case 'card': {
      const rootCls = styledClasses(def, ['hover', 'focus']);
      return `${HEAD}\n${forwardPart('Card', 'div', 'HTMLDivElement', rootCls)}\n${forwardPart('CardHeader', 'div', 'HTMLDivElement', partClasses(def, 'header'))}\n${forwardPart('CardTitle', 'h3', 'HTMLHeadingElement', partClasses(def, 'title'))}\n${forwardPart('CardDescription', 'p', 'HTMLParagraphElement', partClasses(def, 'description'))}\n${forwardPart('CardContent', 'div', 'HTMLDivElement', partClasses(def, 'content'))}\n${forwardPart('CardFooter', 'div', 'HTMLDivElement', partClasses(def, 'footer'))}\nexport { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter }\n`;
    }
    case 'nav':
      return `${HEAD}\nexport interface NavLink { label: string; href: string }\n\nexport interface NavProps extends React.HTMLAttributes<HTMLElement> {\n  brand: string\n  links: NavLink[]\n  action?: NavLink\n}\n\nconst Nav = React.forwardRef<HTMLElement, NavProps>(\n  ({ className, brand, links, action, ...props }, ref) => (\n    <nav ref={ref} className={${cnArr(styledClasses(def, ['hover', 'focus']))}} {...props}>\n      <a href="/" className={cn(${partClasses(def, 'brand').map(q).join(', ')})}>{brand}</a>\n      <ul className={cn(${partClasses(def, 'list').map(q).join(', ')})}>\n        {links.map((link) => (\n          <li key={link.href}>\n            <a href={link.href} className={cn(${partClasses(def, 'link').map(q).join(', ')})}>{link.label}</a>\n          </li>\n        ))}\n      </ul>\n      {action ? <a href={action.href} className={cn(${partClasses(def, 'action').map(q).join(', ')})}>{action.label}</a> : null}\n    </nav>\n  )\n)\nNav.displayName = "Nav"\n\nexport { Nav }\n`;
    case 'hero':
      return `${HEAD}\nexport interface HeroProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {\n  eyebrow?: string\n  title: string\n  description?: string\n}\n\n/** Put Button elements in children: they render in the actions row. */\nconst Hero = React.forwardRef<HTMLElement, HeroProps>(\n  ({ className, eyebrow, title, description, children, ...props }, ref) => (\n    <section ref={ref} className={${cnArr(styledClasses(def, ['hover', 'focus']))}} {...props}>\n      <div className={cn(${partClasses(def, 'inner').map(q).join(', ')})}>\n        {eyebrow ? <p className={cn(${partClasses(def, 'eyebrow').map(q).join(', ')})}>{eyebrow}</p> : null}\n        <h1 className={cn(${partClasses(def, 'heading').map(q).join(', ')})}>{title}</h1>\n        {description ? <p className={cn(${partClasses(def, 'subheading').map(q).join(', ')})}>{description}</p> : null}\n        {children ? <div className={cn(${partClasses(def, 'actions').map(q).join(', ')})}>{children}</div> : null}\n      </div>\n    </section>\n  )\n)\nHero.displayName = "Hero"\n\nexport { Hero }\n`;
    case 'section':
      return `${HEAD}\nexport interface SectionProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {\n  title: string\n  description?: string\n}\n\nconst Section = React.forwardRef<HTMLElement, SectionProps>(\n  ({ className, title, description, children, ...props }, ref) => (\n    <section ref={ref} className={${cnArr(styledClasses(def, ['hover', 'focus']))}} {...props}>\n      <div className={cn(${partClasses(def, 'inner').map(q).join(', ')})}>\n        <h2 className={cn(${partClasses(def, 'heading').map(q).join(', ')})}>{title}</h2>\n        {description ? <p className={cn(${partClasses(def, 'subheading').map(q).join(', ')})}>{description}</p> : null}\n        <div className={cn(${partClasses(def, 'grid').map(q).join(', ')})}>{children}</div>\n      </div>\n    </section>\n  )\n)\nSection.displayName = "Section"\n\nexport interface SectionItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {\n  title: string\n}\n\nconst SectionItem = ({ className, title, children, ...props }: SectionItemProps) => (\n  <div className={cn(${partClasses(def, 'item').map(q).join(', ')}, className)} {...props}>\n    <h3 className={cn(${partClasses(def, 'itemTitle').map(q).join(', ')})}>{title}</h3>\n    <p className={cn(${partClasses(def, 'itemText').map(q).join(', ')})}>{children}</p>\n  </div>\n)\n\nexport { Section, SectionItem }\n`;
    default:
      return '';
  }
}

/** A Storybook CSF file for one component. */
export function storyTsx(kind, def) {
  const Name = pascal(kind);
  const title = `UI/${KINDS[kind].label}`;
  const file = `@/components/ui/${kind}`;
  const meta = (comp) => `import type { Meta, StoryObj } from "@storybook/react-vite"\nimport ${comp} from "${file}"\n\nconst meta = { title: ${q(title)}, component: ${comp.replace(/[{}]/g, '').split(',')[0].trim()} } satisfies Meta\nexport default meta\ntype Story = StoryObj<typeof meta>\n`;
  const story = (name, args, render) => `\nexport const ${pascal(name)}: Story = {${args ? ` args: ${args},` : ''}${render ? ` render: ${render},` : ''} }\n`;
  switch (kind) {
    case 'button':
    case 'badge': {
      const label = kind === 'button' ? 'Get started' : 'New';
      const stories = Object.keys(def.variants || {}).map((v) => story(`variant-${v}`, `{ variant: ${q(v)}, children: ${q(label)} }`)).join('');
      const sizes = kind === 'button' ? Object.keys(def.sizes || {}).map((s) => story(`size-${s}`, `{ size: ${q(s)}, children: ${q(label)} }`)).join('') : '';
      const disabled = kind === 'button' ? story('disabled', `{ disabled: true, children: ${q(label)} }`) : '';
      return `${meta(`{ ${Name} }`)}${stories}${sizes}${disabled}`;
    }
    case 'input':
      return `${meta('{ Input }')}${story('default', '{ placeholder: "you@example.com" }')}${story('disabled', '{ placeholder: "Disabled", disabled: true }')}`;
    case 'card':
      return `${meta('{ Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter }').replace('component: Card,', 'component: Card,')}${story('default', null, '() => (\n    <Card>\n      <CardHeader>\n        <CardTitle>Card title</CardTitle>\n        <CardDescription>A short description of what this card is about.</CardDescription>\n      </CardHeader>\n      <CardContent>Card content goes here.</CardContent>\n      <CardFooter>Footer</CardFooter>\n    </Card>\n  )')}`;
    case 'nav':
      return `${meta('{ Nav }')}${story('default', '{ brand: "Brand", links: [{ label: "Product", href: "#" }, { label: "Pricing", href: "#" }, { label: "Docs", href: "#" }], action: { label: "Sign in", href: "#" } }')}`;
    case 'hero':
      return `import { Button } from "@/components/ui/button"\n${meta('{ Hero }')}${story('default', '{ eyebrow: "Introducing", title: "A headline that states the point", description: "One supporting sentence that says who it is for." }', '(args) => (\n    <Hero {...args}>\n      <Button>Get started</Button>\n      <Button variant="outline">Learn more</Button>\n    </Hero>\n  )')}`;
    case 'section':
      return `${meta('{ Section, SectionItem }')}${story('default', '{ title: "Why teams choose it", description: "Three reasons, in plain words." }', '(args) => (\n    <Section {...args}>\n      <SectionItem title="Fast">Short supporting text.</SectionItem>\n      <SectionItem title="Clear">Short supporting text.</SectionItem>\n      <SectionItem title="Yours">Short supporting text.</SectionItem>\n    </Section>\n  )')}`;
    default:
      return '';
  }
}

export { kebab };
