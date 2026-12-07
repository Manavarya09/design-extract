import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseBezier, normalizeKeyframes, keyframesToCss, toCss, transformToMotion, frameToMotion,
  easingToMotion, toFramerMotion, animationToCode, safeName,
} from '../src/deep/keyframes-to-code.js';

const reveal = [
  { offset: 0, opacity: '0', transform: 'translateY(24px)' },
  { offset: 1, opacity: '1', transform: 'none' },
];

test('keyframes become a CSS @keyframes block', () => {
  const css = keyframesToCss('Fade Up', reveal);
  assert.equal(css, [
    '@keyframes fade-up {',
    '  0% {',
    '    opacity: 0;',
    '    transform: translateY(24px);',
    '  }',
    '  100% {',
    '    opacity: 1;',
    '    transform: none;',
    '  }',
    '}',
  ].join('\n'));
});

test('camelCase properties are written kebab-case and per-frame easing is kept', () => {
  const css = keyframesToCss('c', [
    { offset: 0, backgroundColor: 'red', easing: 'ease-in' },
    { offset: 1, backgroundColor: 'blue' },
  ]);
  assert.match(css, /background-color: red;/);
  assert.match(css, /animation-timing-function: ease-in;/);
});

test('toCss adds the rule that applies the animation', () => {
  const css = toCss('rise', reveal, { durationMs: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', delayMs: 100 }, '.hero h1');
  assert.match(css, /\.hero h1 \{\n  animation: rise 600ms cubic-bezier\(0\.22, 1, 0\.36, 1\) 100ms both;\n\}/);
  assert.equal(toCss('x', [], {}), '');
  assert.match(toCss('spin', reveal, { durationMs: 2000, iterations: 'infinite', easing: 'linear' }), /animation: spin 2s linear infinite both;/);
});

test('offsets are sorted and missing ones spread evenly', () => {
  const n = normalizeKeyframes([{ opacity: 1 }, { opacity: 0.5 }, { opacity: 0 }]);
  assert.deepEqual(n.map((f) => f.offset), [0, 0.5, 1]);
  const s = normalizeKeyframes([{ offset: 1, a: 1 }, { offset: 0, a: 0 }]);
  assert.deepEqual(s.map((f) => f.offset), [0, 1]);
});

test('transforms map to Framer Motion props', () => {
  assert.deepEqual(transformToMotion('translateY(24px)').props, { y: 24 });
  assert.deepEqual(transformToMotion('translate(10px, -20px) scale(0.9) rotate(5deg)').props, { x: 10, y: -20, scale: 0.9, rotate: 5 });
  assert.deepEqual(transformToMotion('none').props, { x: 0, y: 0, scale: 1, rotate: 0 });
  assert.deepEqual(transformToMotion('matrix(1, 0, 0, 1, 0, 24)').props, { x: 0, y: 24, scale: 1, rotate: 0 });
  const rot = transformToMotion('matrix(0, 1, -1, 0, 0, 0)').props;
  assert.equal(rot.rotate, 90);
  assert.equal(transformToMotion('perspective(400px)').leftover, 'perspective(400px)');
});

test('a frame maps to opacity plus transform props', () => {
  assert.deepEqual(frameToMotion({ offset: 0, opacity: '0', transform: 'translateY(24px)' }), { opacity: 0, y: 24 });
});

test('easings map to Framer Motion', () => {
  assert.equal(easingToMotion('ease-out'), 'easeOut');
  assert.equal(easingToMotion('linear'), 'linear');
  assert.deepEqual(easingToMotion('cubic-bezier(0.22, 1, 0.36, 1)'), [0.22, 1, 0.36, 1]);
  assert.deepEqual(easingToMotion('ease'), [0.25, 0.1, 0.25, 1]);
  assert.equal(easingToMotion('steps(4)'), null);
  assert.deepEqual(parseBezier('cubic-bezier(.2,.8,.2,1)'), [0.2, 0.8, 0.2, 1]);
});

test('two frames become initial and whileInView', () => {
  const { props, jsx } = toFramerMotion(reveal, { durationMs: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', delayMs: 150 });
  assert.deepEqual(props.initial, { opacity: 0, y: 24 });
  assert.deepEqual(props.whileInView, { opacity: 1, y: 0, x: 0, scale: 1, rotate: 0 });
  assert.equal(props.transition.duration, 0.6);
  assert.equal(props.transition.delay, 0.15);
  assert.deepEqual(props.transition.ease, [0.22, 1, 0.36, 1]);
  assert.match(jsx, /^<motion\.div/);
  assert.match(jsx, /initial=\{\{ opacity: 0, y: 24 \}\}/);
  assert.match(jsx, /transition=\{\{ duration: 0\.6, delay: 0\.15, ease: \[0\.22, 1, 0\.36, 1\] \}\}/);
  assert.match(jsx, /viewport=\{\{ once: true, amount: 0\.3 \}\}/);
});

test('load-time animations use animate, not whileInView', () => {
  const { props } = toFramerMotion(reveal, { durationMs: 400 }, { inView: false });
  assert.ok('animate' in props);
  assert.ok(!('whileInView' in props));
  assert.ok(!('viewport' in props));
});

test('three or more frames become keyframe arrays with times', () => {
  const frames = [
    { offset: 0, opacity: '0', transform: 'scale(0.8)' },
    { offset: 0.6, opacity: '1', transform: 'scale(1.1)' },
    { offset: 1, opacity: '1', transform: 'scale(1)' },
  ];
  const { props, jsx } = toFramerMotion(frames, { durationMs: 800, easing: 'ease-in-out' }, { inView: false });
  assert.deepEqual(props.animate.opacity, [0, 1, 1]);
  assert.deepEqual(props.animate.scale, [0.8, 1.1, 1]);
  assert.deepEqual(props.transition.times, [0, 0.6, 1]);
  assert.equal(props.transition.ease, 'easeInOut');
  assert.match(jsx, /animate=\{\{ opacity: \[0, 1, 1\], scale: \[0\.8, 1\.1, 1\] \}\}/);
});

test('an infinite loop repeats', () => {
  const { jsx } = toFramerMotion(reveal, { durationMs: 1000, iterations: 'infinite' }, { inView: false });
  assert.match(jsx, /repeat: Infinity/);
});

test('animationToCode returns both outputs', () => {
  const out = animationToCode({ name: 'hero reveal', keyframes: reveal, durationMs: 500, easing: 'ease-out', trigger: 'scroll' }, { selector: '.hero' });
  assert.match(out.css, /@keyframes hero-reveal/);
  assert.match(out.css, /\.hero \{/);
  assert.match(out.framer, /whileInView/);
  assert.equal(animationToCode({ keyframes: [] }).css, '');
});

test('safeName makes identifiers', () => {
  assert.equal(safeName('Fade In!'), 'fade-in');
  assert.equal(safeName('3d'), '_3d');
  assert.equal(safeName(''), 'dl-anim');
});
