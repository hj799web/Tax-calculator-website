# Fiscal Insights local font licences

These files are vendored for local hosting. The application must not request Google Fonts, Fontsource, or other remote font CDNs for the institutional design system.

## Libre Baskerville

- Family: Libre Baskerville
- Files:
  - `libre-baskerville/libre-baskerville-variable.woff2`
  - `libre-baskerville/libre-baskerville-italic-variable.woff2`
- Source: Google Fonts upstream of the Libre Baskerville Project, `ofl/librebaskerville`
  - `LibreBaskerville[wght].ttf`
  - `LibreBaskerville-Italic[wght].ttf`
- Converted to WOFF2 for local web hosting. Glyph outlines were not modified.
- Copyright: 2012 The Libre Baskerville Project Authors (https://github.com/impallari/Libre-Baskerville)
- Licence: SIL Open Font License, Version 1.1. Full text: `libre-baskerville/OFL.txt`
- Reserved Font Name: Libre Baskerville
- Coverage checked for French characters including é è ê à ç ù ô î ï É À Ç œ.

## Inter

- Family: Inter
- File: `inter/inter-variable.woff2`
- Source: Google Fonts `ofl/inter/Inter[opsz,wght].ttf`, from The Inter Project Authors
- Converted to WOFF2 for local web hosting. Glyph outlines were not modified.
- Copyright: 2020 The Inter Project Authors (https://github.com/rsms/inter)
- Licence: SIL Open Font License, Version 1.1. Full text: `inter/OFL.txt`
- Coverage checked for French characters including é è ê à ç ù ô î ï É À Ç œ.
- Financial figures use Inter with `font-variant-numeric: tabular-nums lining-nums`.

## Usage notes

- OFL permits use, study, modification, and redistribution, including embedding in a website.
- Do not sell the font files by themselves.
- Keep the OFL texts with the font files.
- Do not rename the families in a way that violates the Reserved Font Name clause.
- Static pages reuse the same licensed files from `public/fonts/`, with the OFL texts copied beside them.
