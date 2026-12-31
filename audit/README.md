# ModLogs 2.6 appearance audit

The frontend is ready for a coordinated release. This audit used local fixtures. It did not change GitHub Pages, the production database, users, logs, or artwork.

## Findings and changes

The old stylesheet mixed two default palettes, group overrides, later cleanup rules, and an exclusion list targeting almost every button. That chain outranked the custom label color. Other conflicts affected the shift timer, sidebar icons and background, disabled actions, message preview glow, configuration rows, input text, placeholder text, hover colors, and card borders. Switching modes could reuse the last edited flattened colors. Color edits also cleared saved manual text choices, and background rendering mixed raw blob URLs with CSS images.

[Original rule inventory](appearance-rules.csv) lists reviewed selectors and declarations by original starting line, with the original value and disposition. The original stylesheet had 568 forced declarations. The refactor retains 56 for layout, visibility and typography. No color needs forced priority. The stylesheet now groups appearance by component role before the layout rules. Font sizes, main layout, compact navigation and scrolling remain separate from color selection.

The active group's light or dark profile holds explicit choices. Defaults and computed values flow through the palette and surface contrast functions in group-art.js. The component CSS consumes semantic variables for background, card, secondary surface, sidebar, form controls, borders, focus, navigation, labels, buttons and effects. Page, input, opaque, card, sidebar, hover and selected surfaces supply their own contrast values. The editor refreshes the browser theme color. SVG action icons use currentColor. The standalone favicon retains the original branding.

Home features and guide steps, the sidebar, shift controls, generator, suggestions, message editor, recent history, statistics, history filters, group documents, command configuration, settings, developer tools, sign-in, account, dialogs, toast and sync status now use those roles. Warning, error, success, destructive actions, moderation categories, shift states and the syntax palette remain independent. Stock recognition colors adapt for low contrast. Explicit recognition colors are displayed as chosen.

## Using the editor

Select a real group, open Settings and choose the light or dark mode you want to edit in the top bar. General colors opens first. Expand Background and artwork for uploads. A picker, editable six-digit hexadecimal field and Reset share one value. Reset removes the explicit override so the color can follow its parent again.

| Section | Controls |
| --- | --- |
| General colors | Primary and secondary accents, background, cards, sidebar, borders and dividers, input surface |
| Text colors | Primary, secondary, muted, input, placeholder, button and link colors, automatic contrast, Fix contrast |
| Buttons and interactions | Primary and secondary backgrounds, hover, selected item, navigation hover and active, focus outline |
| Background and artwork | Logo, banner, Solid color, Image, Image + tint, tint color and opacity, blur, card and sidebar opacity |
| Advanced appearance | Border width, radius, shadow and glow intensity, username, punishment and violation recognition |

Each category supports reset and applying to both modes. Copy replaces the target mode, including artwork. Theme-wide resets require confirmation. Resets keep uploaded files available. Solid color hides the background while retaining its reference. A new background activates image mode unless solid was explicitly selected. The separate logo can still appear. Manual text edits switch off automatic contrast. Fix contrast turns automatic contrast on while retaining the swatches. Surface opacity affects the paint only.

The app uses one stationary, centered cover layer behind the scrolling workspace with a separate overlay. It decodes images before display, rejects stale asynchronous results and releases unused object URLs. Repainting colors or adjusting tint does not recreate the image. Old shared artwork initially supplies both modes, with separate references for later edits. A reference still used by another group or mode is retained.

## Persistence and release

No new database migration or account metadata is required. The existing user_workspaces JSONB row, revision checks, private object storage, local pending cache and 700 ms debounced saves remain in use. Legacy fields remain readable. New profiles store only chosen overrides and references. The profile version is independent of the database schema version.

Modified application files are index.html, styles.css, group-art.js, script.js and workspace-sync.js. The release archive also contains the unchanged public supabase-config.js and favicon.svg. Extract its seven files together into the site root. Do not publish the archive as a single website file. Keep all JavaScript files alongside index.html. Existing open sessions should reload after deployment to avoid edits through an older client.

## Verification

The browser harness uses a real Chromium engine, canvas conversion and IndexedDB with intercepted HTTP responses, synthetic workspaces and a local copy of the Supabase JavaScript client. Run from the project root with the dependencies described in WORKSPACE-MIGRATION.md.

```sh
node tests/browser.cjs
node tests/browser.cjs --themes
```

Both passed. The updated browser regression covers PNG, JPEG and WebP for both artwork controls, over-limit rejection, upload and database errors, cleanup, lost acknowledgements, revision conflicts, offline recovery, refresh, sign-out and a second browser context. The simulated Authorization value stayed 198 bytes with a 77,003-byte workspace in the final run.

The theme suite in tests/themes.cjs used the requested palettes, plus explicit button colors to exercise label overrides. It covered all seven view containers at 1420 × 940 and 390 × 844, the four modal surfaces, generator focus and suggestions, action hover, disabled controls, navigation, shift actions, configuration tabs, history entries, inputs, scroll coverage, and switching groups and modes. It scanned visible controls and core surfaces for a set of known legacy RGB values. It also checked legacy profile initialization, exact hex edits, resets, mode copying, low contrast recovery, saved manual colors, image identity across edits, tint endpoints, rapid group changes and No Group defaults. The dialogs were rendered with test state, without submitting real account or destructive operations.

| Representative capture | What to inspect |
| --- | --- |
| [Default emerald](default.png) | Baseline generator and compact shift tracker |
| [Purple](purple.png) · [Groups](groups.png) · [History](history.png) | Group controls, input surfaces, history actions and structural lines |
| [Ocean](ocean.png) · [Mobile](mobile.png) | Navigation, layout, editor and compact controls |
| [Crimson](crimson.png) | Accent effects alongside distinct moderation categories |
| [Light](light.png) · [Editor](editor.png) | Light backgrounds, text, form controls, swatches and sample card |
| [Artwork](artwork.png) | Synthetic gradient PNG, tint, blur and translucent surfaces |

Screen captures are representative. Network interception excludes external font downloads, so local fallback fonts can differ from production. The signed-in matrix renders the sign-in container with its authenticated visibility rules. The harness also starts on the signed-out form. Developer-only account access and external browser-native menus were not exercised. Chrome and Edge were unavailable. Physical mobile devices, live multi-device synchronization and the published build still need verification after deployment.

Automatic contrast uses relative luminance with a target of 4.5 to 1, including large text. It estimates the artwork backdrop using a downsampled image and composites the tint and surface opacity. Detailed photographs can have bright and dark areas that differ from this estimate. Inspect those areas visually, especially at low opacity. Manual overrides may be unreadable and the warning is advisory.
