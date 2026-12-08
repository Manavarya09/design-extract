'use client';

// A fresh read, shown the way the brand pages show a gallery brand: the site
// in its own colours, then colour, type, space, motion, components and the
// audit. Built in the browser from the files the read returned (the
// design-language markdown and the DTCG tokens); nothing is fetched again.

import { useMemo } from 'react';
import { brandFromFiles } from '../../../lib/library/read-brand.js';
import { SpecimenHero, SpecimenColour, SpecimenType, SpecimenSpace, SpecimenMotion, SpecimenParts, SpecimenAudit } from './Specimen';

export { brandFromFiles };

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
