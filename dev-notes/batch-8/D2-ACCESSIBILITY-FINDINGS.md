# D2 accessibility findings

Review date: 30 December 2026. Scope: institutional homepage at `/#/welcome`, English and French.

## What was checked

- Skip link to the main content, including that activation keeps the `/#/welcome` hash route and moves focus to `#homepage-main`
- Header landmarks, navigation labels, and language buttons with `aria-pressed`
- Keyboard opening of each educational subject
- Dialog semantics: `role="dialog"`, `aria-modal="true"`, labelled title, Escape to close, focus restored to the opening control
- Focus movement into the panel, Shift+Tab from the initially focused panel, and a Tab cycle among panel controls
- Clickable photograph attribution and licence links in English and French
- Visible focus outlines on homepage links and buttons
- Image alternative text that describes the building
- Responsive layout at 320, 390, 768, 1024, and 1440 CSS pixels
- Language persistence through `localStorage` key `locale`

## Findings

1. Educational subjects are buttons, so they are reachable by keyboard and expose an expanded state while a panel is open.
2. The educational panel is modal. Escape closes it and returns focus to the subject that opened it.
3. The close control is a text button with a 44-pixel minimum height.
4. Source links in the panel open in a new tab with `rel="noopener noreferrer"`.
5. The homepage uses Libre Baskerville for the editorial headline and section titles, and Inter for interface text, matching the institutional type roles.
6. The campaign grid uses two columns on small screens, three from 768 pixels, and four from 1024 pixels.
7. The hero photograph is a content image with a caption, not a background. The photographer name and CC BY 2.0 licence are links.
8. The skip link keeps the Vue hash route and moves keyboard focus to the main landmark.
9. Opening a profile focuses the dialog. Shift+Tab from that initial focus stays inside the panel.

## Remaining review items for visual approval

- Confirm the hero headline measure and photograph crop at the five review widths.
- Confirm French line lengths in the header and campaign labels at 320 pixels.
- A full assistive-technology pass with a screen reader was not run in this environment. Keyboard and accessibility-tree checks were used instead.
