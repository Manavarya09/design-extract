'use client';

// A fresh read, shown the way the brand pages show a gallery brand: the site
// in its own colours, then colour, type, space, motion, components and the
// audit. Built in the browser from the files the read returned (the
// design-language markdown and the DTCG tokens); nothing is fetched again.

import { useMemo } from 'react';
import { parseBrand } from '../../../lib/brands/parse.js';
import { SpecimenHero, SpecimenColour, SpecimenType, SpecimenSpace, SpecimenMotion, SpecimenParts, SpecimenAudit } from './Specimen';

const find = (files, suffix) => Object.keys(files || {}).find((k) => k.endsWith(suffix));

export function brandFromFiles(files, host) {
  const mdKey = find(files, '-design-language.md');
  if (!mdKey) return null;
  let tokens = null;
  const tKey = find(files, '-design-tokens.json');
  try { tokens = tKey ? JSON.parse(files[tKey]) : null; } catch { tokens = null; }
  try {
    const slug = String(host || mdKey.replace(/-design-language\.md$/, '')).replace(/\./g, '-');
    const b = parseBrand(slug, files[mdKey], tokens);
    return b && b.colors && (b.colors.roles.length || b.colors.neutrals.length) ? b : null;
  } catch {
    return null;
  }
}

export default function ExtractSpecimen({ files, host, actions }) {
  const b = useMemo(() => brandFromFiles(files, host), [files, host]);
  if (!b) return null;
  return (
    <div className="spx-extract">
      <SpecimenHero b={b} inline eyebrow={<span className="spx-kicker">Read just now, in a real browser</span>} actions={actions} />
      <SpecimenColour b={b} />
      <SpecimenType b={b} />
      <SpecimenSpace b={b} />
      <SpecimenMotion b={b} />
      <SpecimenParts b={b} />
      <SpecimenAudit b={b} />
    </div>
  );
}
