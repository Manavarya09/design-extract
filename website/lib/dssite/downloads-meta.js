// The files on the downloads page. Names and labels only, so pages can list
// them without pulling the formatters into the browser bundle.

export const DOWNLOADS = [
  { name: 'design-tokens.json', label: 'DTCG tokens', note: 'W3C Design Tokens format, primitive and semantic' },
  { name: 'variables.css', label: 'CSS variables', note: 'Every token as a custom property on :root' },
  { name: 'tailwind-v4.css', label: 'Tailwind v4 theme', note: 'An @theme block for Tailwind CSS v4' },
  { name: 'tokens.scss', label: 'SCSS variables', note: 'Every token as a Sass variable' },
  { name: 'tokens.flat.json', label: 'Flat JSON', note: 'Dotted token names to values' },
  { name: 'ios/DesignTokens.swift', label: 'iOS (SwiftUI)', note: 'Colours, spacing and radii as Swift constants' },
  { name: 'android/Theme.kt', label: 'Android (Compose)', note: 'Jetpack Compose theme' },
  { name: 'android/colors.xml', label: 'Android colors.xml', note: 'Colour resources' },
  { name: 'android/dimens.xml', label: 'Android dimens.xml', note: 'Dimension resources' },
  { name: 'flutter/design_tokens.dart', label: 'Flutter', note: 'A DesignTokens class' },
];

export const DOWNLOAD_NAMES = DOWNLOADS.map((d) => d.name);
