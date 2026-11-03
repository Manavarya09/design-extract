// The bundled icon-library signature sets. Each is a generated module (see
// scripts/build-icon-signatures.mjs) and is loaded the first time it is needed.
// Static import paths so bundlers can see every file.

export const LIBRARY_IDS = ['lucide', 'heroicons', 'tabler', 'material', 'phosphor', 'fontawesome'];

export const LOADERS = {
  lucide: () => import('./lucide.js'),
  heroicons: () => import('./heroicons.js'),
  tabler: () => import('./tabler.js'),
  material: () => import('./material.js'),
  phosphor: () => import('./phosphor.js'),
  fontawesome: () => import('./fontawesome.js'),
};
