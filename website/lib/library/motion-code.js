// "Copy as": a motion's code in the form you ship, written from the values
// its controls hold now. Each motion's meta file carries a template for CSS,
// for the motion package and, where the mapping is honest, for React Native
// Reanimated. A template is the code with {{names}} where a control's value
// goes. Pure, so the page fills it in the browser as the sliders move.
//
//   {{duration}}          the control's value as it is
//   {{duration|s}}        milliseconds as seconds
//   {{easing|motion}}     an easing as the motion package takes it
//   {{easing|rn}}         an easing as Reanimated takes it
//   {{springLinear}}      the spring (controls stiffness and damping) as a CSS linear() easing
//   {{springMs}}          the duration that linear() easing needs, in ms

import { bezierPoints, springEasing } from './motion-math.js';

export const CODE_TARGETS = [
  { key: 'css', label: 'CSS' },
  { key: 'motion', label: 'Motion' },
  { key: 'reanimated', label: 'React Native' },
];

// A feel value is a number or text, or "$prop": the current value of that control.
export const resolveFeel = (feel, values) => (feel || []).map((part) => Object.fromEntries(Object.entries(part).map(([k, v]) => [k, typeof v === 'string' && v.startsWith('$') ? values[v.slice(1)] : v])));

const round = (n) => String(Math.round(n * 1000) / 1000);
const MOTION_NAMES = { linear: '"linear"', ease: '[0.25, 0.1, 0.25, 1]', 'ease-in': '"easeIn"', 'ease-out': '"easeOut"', 'ease-in-out': '"easeInOut"' };
const RN_NAMES = { linear: 'Easing.linear', ease: 'Easing.ease', 'ease-in': 'Easing.in(Easing.ease)', 'ease-out': 'Easing.out(Easing.ease)', 'ease-in-out': 'Easing.inOut(Easing.ease)' };

const FILTERS = {
  s: (v) => round(Number(v) / 1000),
  motion: (v) => MOTION_NAMES[v] || (bezierPoints(v) ? `[${bezierPoints(v).join(', ')}]` : '"linear"'),
  rn: (v) => RN_NAMES[v] || (bezierPoints(v) ? `Easing.bezier(${bezierPoints(v).join(', ')})` : 'Easing.linear'),
};

// A template may be written as a list of lines.
export const templateText = (t) => (Array.isArray(t) ? t.join('\n') : String(t ?? ''));

const springOf = (values) => ({ stiffness: Number(values.stiffness), damping: Number(values.damping), mass: Number(values.mass) || 1 });

// The names a template uses, for checking them against the controls.
export const templateNames = (template) => [...templateText(template).matchAll(/\{\{\s*([a-zA-Z][\w]*)\s*(?:\|\s*(\w+)\s*)?\}\}/g)].map((m) => ({ name: m[1], filter: m[2] || null }));

export function fillTemplate(template, values) {
  return templateText(template).replace(/\{\{\s*([a-zA-Z][\w]*)\s*(?:\|\s*(\w+)\s*)?\}\}/g, (whole, name, filter) => {
    if (name === 'springLinear') return springEasing(springOf(values)).easing;
    if (name === 'springMs') return String(springEasing(springOf(values)).duration);
    if (!(name in values)) return whole;
    const v = values[name];
    if (filter && FILTERS[filter]) return FILTERS[filter](v);
    return typeof v === 'number' ? round(v) : String(v);
  });
}

// What is wrong with a motion's templates, if anything.
export function checkTemplates(id, code, controls) {
  const problems = [];
  const props = new Set((controls || []).map((c) => c.prop));
  if (!code || !templateText(code.css) || !templateText(code.motion)) problems.push('needs "code" with a css and a motion template');
  for (const [target, template] of Object.entries(code || {})) {
    if (!CODE_TARGETS.some((t) => t.key === target)) { problems.push(`code.${target}: not a known target`); continue; }
    if (templateText(template).trim().length < 20) problems.push(`code.${target}: too short to be useful`);
    for (const { name, filter } of templateNames(template)) {
      if (name === 'springLinear' || name === 'springMs') { if (!props.has('stiffness') || !props.has('damping')) problems.push(`code.${target}: {{${name}}} needs controls named stiffness and damping`); continue; }
      if (!props.has(name)) problems.push(`code.${target}: {{${name}}} is not a control`);
      if (filter && !FILTERS[filter]) problems.push(`code.${target}: unknown filter ${filter}`);
    }
  }
  // No template may lean on a library nothing is taken from.
  if (/gsap|animate\.css|react-?bits|animate-ui/i.test(JSON.stringify(code || {}))) problems.push('code names a library nothing may be taken from');
  return problems.map((p) => `${id}: ${p}`);
}
