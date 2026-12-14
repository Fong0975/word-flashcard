# Design System

Source of truth for the visual language of the Flashcard web app (`./web/`).
It documents what the code **currently does** (glassmorphism on Tailwind CSS, `dark` + light themes); it does not propose a new aesthetic.

Key design point: **no browser-default focus ring.** The blue default outline / glow on focused inputs and buttons is suppressed for mouse focus; interactive elements supply their own glass-style focus indicator, and a global keyboard-only outline is the fallback for any element that does not (see §9).

Authoritative sources:

| Concern | File |
| --- | --- |
| Shared glass classes, scrollbar, keyframes | `web/src/index.css` |
| Primary palette, glass shadows, backdrop, dark-mode variant (`@theme`, `@utility`, `@custom-variant`) | `web/src/index.css` |
| Page backdrop | `web/src/components/layout/PageBackground.tsx` |
| Theme switching | `web/src/hooks/useDarkMode.ts` |
| Chart glass tokens | `web/src/components/ui/charts/chartGlassStyles.tsx` |

## 1. Theming model

- Tailwind v4 class-based dark mode (`@custom-variant dark (&:where(.dark, .dark *))` in `index.css`). `useDarkMode` toggles the `dark` class on `<html>`, persists the choice in `localStorage['theme']`, and falls back to `prefers-color-scheme`.
- `hover:` is redefined as plain `&:hover` (`@custom-variant hover` in `index.css`), so it also fires on tap on touch devices as in Tailwind v3. An `@layer base` block keeps the other v3 defaults: bare `border` / `divide-*` are `gray-200`, unstyled placeholders are `gray-400`, and enabled buttons use `cursor: pointer`.
- **Light is the absence of `dark`.** Every glass class therefore defines the light values as the default and the dark values behind `dark:`.
- `index.html` sets `theme-color` per scheme: `#ffffff` (light), `#1f2937` (dark).
- `body` carries the same base fill as `PageBackground` (`gray-100` light, `gray-950` dark), so overscroll never shows another color. There is no `data-theme` attribute and no `--app-bg` variable; the theme is class-based only.

## 2. Color

### 2.1 Brand / primary

Tailwind `primary` scale (blue, equal to Tailwind `blue`), defined as `--color-primary-*` in the `@theme` block of `index.css`, which also mirrors 50/100/500–900 as `--primary-*` CSS variables.

Use `primary-*` for brand and interaction colors (active tab, focus rings, selected toggles, spinners, links, hover tints). Use `blue-*` only for the **info** status (Toast, `.markdown-alert-note`, log level INFO, informational banners).

| Token | Hex | Typical use |
| --- | --- | --- |
| `primary-50` | `#eff6ff` | |
| `primary-100` | `#dbeafe` | |
| `primary-200` | `#bfdbfe` | Dark selected-menu text |
| `primary-300` | `#93c5fd` | Light backdrop |
| `primary-400` | `#60a5fa` | Dark hover/focus tint, focus ring, dark checked border; light backdrop |
| `primary-500` | `#3b82f6` | Dark primary CTA fill, hover tint, light focus ring; dark backdrop |
| `primary-600` | `#2563eb` | Light primary CTA fill; dark CTA hover; dark backdrop |
| `primary-700` | `#1d4ed8` | Light CTA hover; light selected-menu text; dark backdrop |
| `primary-800` | `#1e40af` | |
| `primary-900` | `#1e3a8a` | |

### 2.2 Neutrals

Tailwind `gray` is the only neutral scale.

| Role | Light | Dark |
| --- | --- | --- |
| Page base (`PageBackground`) | `gray-100` | `gray-950` |
| Heading / primary text | `gray-900` | `white` |
| Body text | `gray-700` / `gray-600` | `gray-200` / `gray-300` |
| Supporting text (dates, counts, captions) | `gray-600` (`.text-supporting`) | `gray-400` |
| Subtle icons / decorative glyphs only (never text) | `gray-500` (`.text-subtle`) | `gray-500` |
| Disabled text | `gray-400` | `gray-500` |
| Divider (non-glass) | `gray-200` | `gray-700` |
| Input placeholder | `gray-500` | `gray-400` |
| Glass border | `white/40`–`white/70` | `white/[8%]`–`white/[12%]` |
| Glass top highlight (`--glass-highlight`) | `white` / .70 | `white` / .14 |

### 2.3 Semantic (status) colors

All semantic colors use the stock Tailwind scales; each has a light surface/text pair and a dark pair. The surface / border / text columns below describe tinted status surfaces such as the inline `ErrorMessage` (`.glass-alert-error`, §4.2). A Toast is neutral glass (`.glass-panel-dropdown`) with neutral text (`gray-900` / `gray-100`); it shows its status only on the icon chip (`*-100` light, `*-900/50` dark, icon `*-600` / `*-400`, warning `yellow-700` / `yellow-400`) and the 2px progress line.

| Status | Light surface / border | Light text | Dark surface / border | Dark text | Icon / progress |
| --- | --- | --- | --- | --- | --- |
| Success | `green-50/70` / `green-200` | `green-800` | `green-900/40` / `green-700` | `green-200` | `green-400` (bar `green-400`, dark `green-500`) |
| Error / danger | `red-50/70` / `red-200` | `red-800` (body `red-700`) | `red-900/40` / `red-700` | `red-200` (body `red-300`) | `red-400` |
| Warning | `yellow-50/70` / `yellow-200` | `yellow-800` | `yellow-900/40` / `yellow-700` | `yellow-200` | `yellow-400` |
| Info | `blue-50/70` / `blue-200` | `blue-800` | `blue-900/40` / `blue-700` | `blue-200` | `blue-400` |

Confirm / action fills are glass CTAs: danger = `.glass-button-danger` (`red-600/90`), warning = `.glass-button-warning` (`yellow-700/90`), success = `.glass-button-success` (`green-700/90`), info = `.glass-button-primary` (`primary-600/90`). Light fills are one step darker than the status hue's usual `-500`/`-600` so white text stays at WCAG AA (4.5:1); dark fills keep their lower alpha.

Markdown alerts (`.markdown-alert-*`) use a 4px left border: note = blue, tip = green, important = purple, warning = yellow, caution = red (`-500` light, `-400` dark; title text `-600` light, `-400` dark). Their body surface is translucent glass (`gray-50/70` light, `gray-900/40` dark, `shadow-sm`, no blur); only the left border and title carry the type color.

### 2.4 Backdrop (what the glass blurs)

`PageBackground` is one fixed element painting the page base plus a stack of static `radial-gradient`s (`bg-glass-backdrop` / `dark:bg-glass-backdrop-dark`, defined as `@utility` rules in `index.css`). No `filter` and no animation. Glass has nothing to show without it, so every page shell must include it.

Two kinds of shape, sized in `vmax` so the composition scales with the viewport:

- **Washes** fade evenly to transparent and set the overall tone.
- **Orbs** keep a near-flat core and a short falloff, so they remain recognisable shapes through a panel's backdrop blur. This shape detail is what makes a panel read as glass rather than as a flat tint.

All shapes stay in the `primary` blue family; only lightness and alpha vary.

| Shape | Radius | Position | Light (peak) | Dark (peak) |
| --- | --- | --- | --- | --- |
| Wash, top-left | 46vmax | 0% 0% | `primary-300` / .50 | `primary-600` / .22 |
| Wash, top-right | 44vmax | 100% 5% | `primary-200` / .50 | `primary-700` / .22 |
| Wash, bottom-left | 42vmax | 30% 105% | `primary-300` / .40 | `primary-700` / .26 |
| Orb, right | 16vmax | 78% 38% | `primary-400` / .24 | `primary-500` / .16 |
| Orb, center | 11vmax | 50% 46% | `primary-300` / .32 | `primary-600` / .18 |

Do not reintroduce `sky` / `indigo` into the backdrop or UI. The peak alphas are capped so supporting text keeps AA on the lightest glass tier — re-check contrast before raising one or overlapping two cores.

### 2.5 Scrollbar

Thin (8px), transparent track, pill thumb.

| State | Light | Dark |
| --- | --- | --- |
| Thumb | `rgb(100 116 139 / .40)` | `rgb(148 163 184 / .35)` |
| Thumb hover | `rgb(100 116 139 / .60)` | `rgb(148 163 184 / .55)` |

## 3. Typography

- **Font family: Tailwind defaults.** No custom `--font-*` theme variable in `index.css`, no `@font-face`, no web-font links. Body text is the system sans stack (`font-sans`); `font-mono` (system mono) is used only for rank numbers, logs and the markdown editor. Do not introduce a web font unless explicitly asked.
- Plugin: `@tailwindcss/typography` (`prose`) for rendered markdown.
- Base size 16px (Tailwind default). Weights stay within 400 / 500 / 600 (`font-semibold` is the heaviest; no `font-bold`). Figures (counts, scores, ranks) use `tabular-nums`. Italic is not used for emphasis or notes; use `.text-supporting` for quieter text.

| Role | Classes |
| --- | --- |
| App title (Header) | `text-2xl font-semibold text-gray-900 dark:text-white` |
| Empty-state title | `text-xl font-semibold text-gray-900 dark:text-white` |
| Section / modal title | `text-lg font-semibold` (modal: `gray-900`/`white`; collapsible: `gray-800`/`gray-200`) |
| Dialog title | `text-lg font-medium text-gray-900 dark:text-white` |
| Body | `text-base` / `text-sm`, `text-gray-700 dark:text-gray-200` |
| Buttons, tabs, menu items, toasts | `text-sm font-medium` |
| Dialog message | `text-sm text-gray-600 dark:text-gray-400` |
| Rank / numeric badge | `font-mono text-base font-semibold tabular-nums` |
| Log / code | `font-mono text-xs` |
| Chart labels & tooltips | `text-xs` (12px) |

**Text fields never go below 16px on touch devices.** iOS Safari zooms the whole page in when a text-entry control (`input` of a text-like type, `select`, `textarea`) with a computed font size under 16px gains focus, and does not zoom back out afterwards, so the user has to pinch the page back by hand. A global rule at the end of `index.css` (`@media (pointer: coarse)`, unlayered so it beats `text-sm` / `text-xs` utilities) forces `font-size: 16px` on those controls; fields already using `text-base` or larger (`text-lg`, `text-xl`, `text-2xl`) keep their size. Consequences for new work:

- Keep this rule intact. Removing it, moving it into an `@layer` (a utility such as `text-sm` would then win again), or narrowing its selector brings back the zoom-on-focus bug on every field styled `text-sm` / `text-xs` (e.g. the Quiz Setup category counts, notes search, log filters, the monospace markdown editor).
- Do not rely on `text-sm` / `text-xs` to shrink a field on phones; it is ignored there by design. Size the surrounding layout for 16px text.
- Do not "fix" a zoom bug by adding `maximum-scale=1` or `user-scalable=no` to the viewport meta: it blocks pinch-zoom for everyone (an accessibility failure) and iOS ignores it anyway.
- Checkboxes, radios, file / range / color inputs and buttons are excluded because they take no typed text and do not trigger the zoom.

Use `.text-supporting` / `.text-subtle` instead of hand-writing gray pairs for these two tiers; plain `hover:` / `group-hover:` color utilities still override them. Not every existing usage has been migrated yet.

Use `.text-error` (`red-600` light, `red-400` dark) for error text, required-field asterisks and error icons instead of `text-red-500`, which is below AA on light glass. Status-colored icons and numbers on tinted light backgrounds use `*-600`/`*-700` (`yellow-700`, `amber-700`), keeping `*-400` for dark only.

Contrast rule: body and control text must reach WCAG AA (4.5:1) on the glass surface they sit on. The lightest allowed text on light glass is `gray-500`; on dark glass `gray-400`. `gray-400` on light and `gray-500` on dark are for disabled states only.

## 4. Glass system

All glass surfaces are shared `@layer components` classes in `index.css`. Use them; do not re-spell the utility strings. A glass surface = **translucent fill + 1px light edge + top highlight + backdrop blur + soft shadow**. Blurred tiers that sit directly over the backdrop or page content (`.glass-panel`, `.glass-panel-strong`, `.glass-panel-dropdown`) also apply `backdrop-saturate-125`, so the colors behind come through vivid rather than washed out; it shares the blur's single `backdrop-filter` pass.

### 4.1 Blur scale

| Tailwind | Radius | Used by |
| --- | --- | --- |
| `backdrop-blur-lg` | 16px | `.glass-panel` |
| `backdrop-blur-xl` | 24px | `.glass-panel-strong`, `.glass-panel-dropdown` |
| chart tooltip | `6px` (inline style) / `backdrop-blur-md` | `chartGlassStyles` |

Higher blur = higher elevation in the layer stack (page → panel → overlay).

Blur budget: `backdrop-filter` is the most expensive property in the system, so only surfaces that sit **directly over the backdrop or over page content** carry it. Everything that lives inside one of those surfaces — `.glass-panel-card` rows, inputs, buttons, checkboxes, radios, tints, the progress track, markdown alerts — is a translucent fill with an edge and highlight but **no blur**: what is behind it has already been blurred by its container, so a second pass costs a filter per element and changes nothing visible. Hover and focus states never add blur, and `backdrop-filter` is never transitioned. Do not add `backdrop-blur-*` to a new nested surface or to a list item.

### 4.2 Surface tiers (opacity + border)

| Class | Light fill | Light border | Dark fill | Dark border | Blur | Shadow | Role |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `.glass-panel` | gradient `white/[18%]` → `white/[6%]` (to bottom-right) | `white/40` | gradient `white/[5%]` → `white/[2%]` | `white/[8%]` | `lg` + saturate 125 | `glass` | Page content card, tab wrapper, large containers |
| `.glass-panel-card` | `white/[22%]` | `white/60` | `white/[5%]` | `white/[12%]` | none | `glass` | Per-record rows nested **inside** a `.glass-panel` (EntityCard, NoteCard, CollapsibleSection) |
| `.glass-panel-strong` | gradient `white/[62%]` → `white/[55%]` | `white/60` | gradient `gray-800/[68%]` → `gray-800/[60%]` | `white/[8%]` | `xl` + saturate 125 | `glass` (Modal/Dialog add `shadow-glass-raised`) | Header, Modal, ConfirmationDialog |
| `.glass-input` | `gray-100/70` | `white/70` | `gray-900/50` | `white/10` | none | `xs` | Text inputs / textareas / date pickers |
| `.glass-checkbox` | `white/30` (checked `primary-500/80`) | `white/70` (checked `primary-500`) | `white/10` (checked `primary-500/80`) | `white/20` (checked `primary-400`) | none | `xs` | Native checkbox |
| `.glass-radio` | `white/60` (checked `primary-500/80`) | `gray-500` (checked `primary-500`) | `white/10` (checked `primary-500/80`) | `gray-400` (checked `primary-400`) | none | `xs` | Native radio (round, white dot when checked), same keyboard focus ring as `.glass-checkbox`. Unchecked edge is a solid gray (≥3:1) rather than `white/*`, which vanishes on white cards |
| `.glass-switch` | `red-500/80` (checked `green-600/85`) | `white/50` | `red-400/35` (checked `green-400/40`) | `white/15` | none | light: none; dark: inset `glass` highlight + edge only (no ambient shadow) | Native radio drawn as a 44×24px pill switch: white knob slides left → right (150ms, off under reduced motion), faint `white/70` "X" beside the knob when off and "O" when on. Light fills are saturated so the white knob keeps ≥3:1; dark fills are softer and translucent. Same keyboard focus ring as `.glass-radio`. Used for the correct-answer switch beside each Question form option |
| `.glass-alert-error` | `red-50/70` | `red-200` | `red-900/40` | `red-700` | none | `xs` | Inline `ErrorMessage` banner (text / icon colors set per usage) |
| `.glass-progress-track` | `white/20` | `white/30` | `gray-800/30` | `white/10` | none | `inner` | Quiz progress track (fill stays solid primary) |
| `.glass-card-hover` | hover: `gray-100/70`, border `primary-300/70`, `shadow-glass-raised` | unchanged | hover: `gray-800/60`, border `primary-500/40` | unchanged | none | `glass-raised` on hover | Add next to `.glass-panel-card` on clickable record rows (EntityCard, NoteCard) |
| `.glass-panel-dropdown` | `white/90` | `white/60` | `gray-800/90` | `white/[8%]` | `xl` + saturate 125 (radius `xl`) | `glass-raised` | Every small floating panel: Info and Settings dropdown panels, `DropdownMenu` (sort, page, answer and familiarity selects, action menus) and `Toast`; `Tooltip` overrides the radius to `rounded-lg`. Near-opaque so its text stays readable over the list rows and form fields behind it; do not use `.glass-panel-strong` for a menu or toast |
| `.glass-glow` + `.glass-glow-green` / `-yellow` / `-red` / `-blue` | unchanged | tone / .60 (`green-500`, `yellow-500`, `red-500`, `blue-500`) | unchanged | tone / .50 (`green-400`, `yellow-400`, `red-400`, `blue-400`) | none | `glass-glow` | Modifier stacked on a `.glass-panel*` surface: a tinted rim light (inner edge glow + short outer halo) in a status hue. Used on the quiz content card (`DetailPageLayout` `cardClassName`): the word quiz shows the current word's familiarity (`getFamiliarityGlowClass`), and the question quiz shows the outcome of the submitted answer while it is under review (`getAnswerGlowClass`: green when correct, red when incorrect, no glow while answering). Also stacked with `-blue` on the `MarkdownEditorField` box (`.glass-input`) while a word link suggestion banner is shown below its toolbar; the `.glass-input.glass-glow` rule lets it beat the field's own shadow and border, and the box fades it in and out over 300ms (off under reduced motion). A tone class is required (it sets `--glass-glow`). Static: no keyframes, no extra layer, no blur. Pair it with a text equivalent (`sr-only`) so the status is not carried by color alone |
| `.glass-glow-bar` (+ a `.glass-glow-*` tone) | tone / .80 (`gray-400` without a tone) | `white/50` | tone / .80 | `white/20` | none | inset highlight + edge only (no outer halo) | Familiarity bar (shared `FamiliarityBar`: word detail header, word quiz question and answer stages, and as a vertical `h-12 w-1.5` band on the left of each `WordCard` row) and accuracy bar (`AccuracyBar`: a full-width `h-1.5` band laid over the bottom border of each `QuestionCard` row, `rounded-b-xl rounded-t-none` so it follows the card's bottom corners; tone from `getAccuracyToneClass`, neutral when never practiced). `h-2`, `rounded-full`; add size and margin per use. Static; only a tone change transitions (300ms) |
| `.glass-tint-green` | `green-100/50` | `green-300/60` | `green-900/30` | `green-700/40` | none | none | Collapsible dictionary lookup section; add `overflow-hidden` and rounding per use. Other collapsible sections use the neutral `CollapsibleSection` (`.glass-panel-card`) |
| `.glass-interactive` | transparent → `primary-500/[15%]` hover/focus, `/25` active | transparent | transparent → `primary-400/20` hover/focus, `/30` active | transparent | none | `xs` on hover/focus | Secondary buttons, icon buttons, back button |
| `.glass-border-subtle` | n/a (border only) | `gray-500/25` | n/a | `white/15` | none | none | Modifier stacked on `.glass-interactive` for standalone buttons (Cancel, Quick select, ActionButton, mobile pagination) so they read as buttons at rest. Do not use inside an already-bordered group (segmented toggles, toolbars). Defined after `.glass-interactive` so it overrides its transparent border |
| `.glass-nav-button` / `.glass-nav-button-group` | transparent → `gray-100/60` hover/focus (`-group`: parent `group` hover or focus-within) | transparent | transparent → `gray-800/50` hover/focus | transparent | none | none | Header icon buttons (theme toggle; `-group` variant for the Info and Settings dropdown triggers). Icon `gray-500` / `gray-400` → `gray-900` / `white` |
| `.glass-hover-fill` | transparent → `gray-100/60` hover | transparent | transparent → `gray-800/50` hover | transparent | none | none | Hover fill for bordered buttons (Pagination nav buttons); border and text color stay with the usage |
| `.segmented-divider` | `border-l white/30` | `white/30` | `border-l white/10` | `white/10` | none | none | Left divider on every segment except the first in a segmented control (applied by the shared `SegmentedToggle`) |
| `.glass-button-primary` | `primary-600/90` (hover `primary-700/90`) | transparent | `primary-500/60` (hover `/75`) | transparent | none | `sm` (dark `md`) | Primary CTA, active filter / page |
| `.glass-button-success` | `green-700/90` (hover `green-800/90`) | transparent | `green-600/60` (hover `/75`) | transparent | none | `sm` (dark `md`) | Success / fetch CTA |
| `.glass-button-danger` | `red-600/90` (hover `red-700/90`) | transparent | `red-600/60` (hover `/75`) | transparent | none | `sm` (dark `md`) | `ConfirmationDialog` `danger` confirm |
| `.glass-button-warning` | `yellow-700/90` (hover `yellow-800/90`) | transparent | `yellow-600/60` (hover `/75`) | transparent | none | `sm` (dark `md`) | `ConfirmationDialog` `warning` confirm |
| `.focus-ring` / `-danger` / `-success` / `-warning` | unchanged | unchanged | unchanged | unchanged | none | none | Keyboard focus ring (`focus-visible:ring-2`, `primary-400/60`, `red-400/60`, `green-400/60`, `yellow-500/60`) for buttons/links without a glass class; add `focus-visible:ring-inset` under `overflow-hidden` parents. One shared rule also serves every `.glass-button-*`; the tone only sets `--focus-ring-rgb` |

Layering invariants (documented in `index.css`; breaking them makes a surface vanish):

1. A panel tone must stay visibly different from the page base (light `gray-100`, dark `gray-950`). Blending a color onto an identical backdrop is a no-op.
2. A nested surface must read as **less transparent** than its container. A `glass-panel-card` (22 / 5 %) stacks its fill on top of the `glass-panel` behind it (22→8 / 5→2 %) and is outlined by its border and top highlight; `glass-panel-strong` (66→55 % white / 68→60 % `gray-800`) is the densest container tier. Its fill must not drop below 55 % (light) / 60 % (dark): modals and dialogs open over page text, which shows through a thinner fill.
3. A field must be more opaque than the modal it sits in (`glass-input` reads as a well).
4. Primary CTAs are far more opaque than `.glass-interactive`'s resting state so they stay the clearest action.

Dark vs light differences (summary): light glass is **white-tinted** with a bright white edge (`white/50–70`). Dark `.glass-panel` and `.glass-panel-card` are tinted with **low-alpha white** (2–5 %), which brightens the backdrop instead of graying it, with a faint white edge (`white/10–12`); the tiers that sit over sharp content (`.glass-panel-strong`, `.glass-panel-dropdown`, inputs) stay **gray-800/900-tinted** for legibility. Dark CTAs drop from `/90` to `/60` alpha so the backdrop colors still read.

Contrast budget: every white fill in dark raises the surface luminance, so the dark panel/card alphas and the dark backdrop peaks (§2.4) are tuned together to keep `gray-400` text at AA on a card over the brightest backdrop shape. Raise one only after re-checking the other. `.glass-panel-strong` keeps a dense light fill because the modal scrim darkens what is behind it, which would otherwise pull `gray-600` text below AA.

### 4.3 Overlays and non-glass surfaces

| Surface | Light | Dark |
| --- | --- | --- |
| Modal / dialog scrim | `bg-black/30` | `bg-black/30` (same) |
| Toast | `.glass-panel-dropdown` + status icon chip + 2px progress line | same class |
| Inline `ErrorMessage` | `.glass-alert-error` | same class |
| Chart tooltip | frosted dark for **both** themes: `rgba(31,41,55,.85)`, border `rgba(255,255,255,.15)`, text `#f3f4f6`, blur 6px (recharts inline styles cannot read `dark:`) | same |
| Chart bars | stroke `rgba(255,255,255,.25)` @ 0.5px, fill opacity `0.85` (daily trend bars use `TREND_BAR_FILL_COLOR` = the practice color at 25% alpha, so the legend swatch matches, and the lines on top stay the focus); practice count bars (distribution and trend) fill `--chart-practice-bar` (`PRACTICE_COUNT_BAR_COLOR`) = `#3b82f6` (`primary-500`) | same, except `--chart-practice-bar` = `#60a5fa` (`primary-400`) |
| Multi-series chart tooltip items | `GlassTooltipContent`: item text stays `#f3f4f6`; the series color is shown as a 10px swatch (`border-white/50`) instead of tinting the text, so dark series stay legible | same |
| Trend lines | 3.5px line (`renderHaloLine`) with no outline: the 4.5px halo behind it uses `--chart-line-halo` (`TREND_LINE_HALO_COLOR`) = `transparent` in both themes; the Trend legend (`TrendLegendContent`) draws line series as a line with a white-filled dot; data points r 3.5px, white fill with a 2px ring in the line color; line colors: the tracked series (`--chart-line-improvement` / `--chart-line-accuracy`) = `#1d4ed8` (`primary-700`), the supporting series (`--chart-line-familiarity`) = `#64748b` (`slate-500`); series stay identifiable by legend label and tooltip swatch, not by hue alone | same, except improvement / accuracy = `#93c5fd` (`primary-300`), familiarity = `#94a3b8` (`slate-400`) |
| Chart line dots | `GlassDot`: solid status fill, bar edge stroke, radius 4px (6px while hovered) | same |
| History line charts | no axis lines or tick marks; tick labels offset 10px from the plot | same |

### 4.4 Fallbacks

Both live at the end of the `@layer components` block in `index.css`, after the glass classes they override. A new blurred tier must be added to both.

| Condition | What changes |
| --- | --- |
| `@supports not (backdrop-filter)` | Tiers that float over sharp content take a near-opaque fill so text stays legible without blur: `.glass-panel-strong` and `.glass-panel-dropdown` → `white/95` / `gray-800/95`. `.glass-panel` is unchanged (the backdrop behind it is already soft). |
| `prefers-reduced-transparency: reduce` | Every blurred tier drops its blur and gradient: `.glass-panel` → `white/90` / `gray-900/95`; the others as above. Their border becomes solid (`gray-200` / `gray-700`). Nested surfaces keep their fills. |

## 5. Radius

| Token | px | Used by |
| --- | --- | --- |
| `rounded-sm` | 4 | `.glass-checkbox`, scrollbar-picker icon |
| `rounded-md` | 6 | Inline `prose-code`, chart tooltip, `.markdown-alert` (right side only, `rounded-r-md`) |
| `rounded-lg` | 8 | Controls: buttons, inputs (`.glass-input`), segmented toggles, pagination, header icon buttons, `Tooltip`, logo |
| `rounded-xl` | 12 | Cards and floating panels: record rows (`.glass-panel-card`), stat tiles, banners, `.glass-panel-dropdown`, `Toast` |
| `rounded-2xl` | 16 | Panels and modals: page-level `.glass-panel` containers, `Modal`, `ConfirmationDialog`, quiz result panels |
| `rounded-full` | 9999 | Spinners, progress track, scrollbar thumb, icon bubbles, `.glass-radio`, `.glass-switch` |

Rule: controls = `md`, containers = `lg`, pills/circles = `full`. Nothing larger than `lg` is used on rectangular surfaces.

## 6. Shadow

Shadows are deliberately low-key so glass edges, not drop shadows, carry the depth.

The `glass` tokens (`--shadow-glass*` in the `@theme` block of `index.css`) bundle the glass lighting into one `box-shadow`: an inset 1px top highlight, an inset 1px bottom edge, and a soft ambient shadow. Their colors are the `--glass-highlight`, `--glass-edge` and `--glass-shadow` variables in `index.css` (`:root` for light, `.dark` for dark), so one class serves both themes. A stock `shadow-*` utility on the same element replaces the whole value, highlight included — use `shadow-glass-raised` to lift a glass panel instead.

| Token | Use |
| --- | --- |
| `shadow-glass` | `.glass-panel`, `.glass-panel-card`, `.glass-panel-strong` at rest |
| `shadow-glass-raised` | Modal and dialog panels, `.glass-panel-dropdown` (menus, Toast), `.glass-card-hover` on hover |
| `shadow-glass-glow` | `.glass-glow`: `shadow-glass` plus `inset 0 0 28px -8px` and `0 0 14px 0` in the `--glass-glow` hue. The outer halo is kept within the 12px page gutter so the `overflow-hidden` page shell does not cut it off at phone width |
| `shadow-xs` | Inputs, checkbox, radio, error banner, pagination group |
| `shadow-inner` | Progress track |
| `shadow-sm` (dark: `shadow-md`) | CTA buttons |

| Variable | Light | Dark |
| --- | --- | --- |
| `--glass-highlight` | `rgb(255 255 255 / .70)` | `rgb(255 255 255 / .14)` |
| `--glass-edge` | `rgb(15 23 42 / .06)` | `rgb(0 0 0 / .25)` |
| `--glass-shadow` | `rgb(30 58 138 / .14)` | `rgb(0 0 0 / .45)` |
| `--glass-glow` (RGB channels, set by the tone class) | `-500` of the tone | `-400` of the tone |
| `--glass-glow-inner` / `-outer` / `-edge` (alphas) | `.28` / `.40` / `.60` | `.24` / `.32` / `.50` |

## 7. Spacing and layout

- Page shell: `max-w-7xl` (Header) / `w-full max-w-4xl` (home content, detail pages); gutters `px-4 sm:px-6 lg:px-8` (Header), `px-4 sm:px-3 lg:px-10` (detail content).
- Header height `h-16`; panel padding `px-3`, growing to `lg:px-6` on large screens.
- Safe areas: root shell uses `pt-[env(safe-area-inset-top)]` and `pb-[max(1rem,env(safe-area-inset-bottom))]` (iOS standalone / `viewport-fit=cover`).
- Button padding: `px-4 py-2` (standard), `p-2` (icon-only, ≈36–40px), tab `py-4`.
- Responsive breakpoints are Tailwind defaults; phone width is the baseline (`sm` = 640px is where toasts leave the bottom edge and tab icons appear).

## 8. Motion

| Pattern | Duration / easing | Notes |
| --- | --- | --- |
| Color / surface transitions (`transition-colors`) | 200ms (Tailwind default easing) | Buttons, tabs, menu items. `.glass-interactive` also transitions `box-shadow`. List rows (`EntityCard`, `NoteCard`) name their transitioned properties explicitly instead of `transition-all` |
| Modal panel | none | Rendered on open without a transition; there is no `transition-all` anywhere |
| Glass glow tone change (`.glass-glow`) | 300ms, `box-shadow` + `border-color` only | Runs once when the tone changes; the glow itself never animates (no pulse) |
| Chevron rotate | 200ms | `CollapsibleSection`, `ActionButton` |
| Quiz progress fill | `transition-transform` 300ms `ease-out` | `scaleX` from the left, not `width`, so layout is not animated |
| Toast enter | `slide-in-right` 0.2s `ease-out`, 24px fade-slide (below 640px: `slide-in-bottom`, 16px) | Defined in `index.css`; toasts leave without an exit animation |
| Toast progress bar | `toast-progress` linear, duration = toast duration (default 4000ms) | `scaleX(1→0)` from the left |
| Spinner | Tailwind `animate-spin` | |
| Smooth scroll | `html { scroll-behavior: smooth }` | |

Reduced motion: `@media (prefers-reduced-motion: reduce)` collapses all animation/transition durations to `0.01ms`, forces one iteration and disables smooth scroll. New motion must work under this rule and stay ≤300ms. Cards and icons do not scale, rotate or translate on hover; hover is a color, border or shadow change only.

Light vs dark: motion is identical in both themes.

## 9. Focus and accessibility

- Mouse focus shows nothing (`:focus:not(:focus-visible)` has no outline). Keyboard focus falls back to a global `2px` `primary-400/70` outline (`@layer base`, `:focus-visible`), so an element without its own ring (Tab buttons, plain links) is never left without an indicator; `[tabindex='-1']` containers stay unmarked. Elements that draw their own ring opt out of the fallback with `outline-hidden` (a utility, so it beats the base layer). Prefer supplying a glass-style indicator:
  - Primary / success CTA, checkbox: `focus-visible:ring-2` (`primary-400/60`, `green-400/60`, `red-400/60` or `yellow-400/60` for buttons; `primary-500` for checkbox). No `ring-offset-*`: its default offset color is white and shows as a white gap around the ring on dark glass.
  - `.glass-input`: `focus:border-primary-400/70 focus:ring-2 focus:ring-primary-400/30` (dark: `/50` border, `/20` ring).
  - `.glass-interactive`: `focus-visible:` mirrors the hover tint (`primary-500/[15%]` light, `primary-400/20` dark) plus shadow.
  - Pagination mobile buttons: `focus-visible:ring-2 focus-visible:ring-primary-500`.
- Use `focus-visible:ring-*`, not `focus:ring-*`, on buttons and other click targets: `focus:` also fires on mouse click and leaves a conspicuous ring on the clicked element. `focus:ring-*` is for text fields only (`.glass-input`, search bars, the markdown editor wrapper), where the ring should show on any focus. Do not add `ring-offset-*`.
- Buttons and links that have no glass class (`.glass-interactive`, `.glass-button-*`) take `.focus-ring` (or the `-danger` / `-success` / `-warning` variant matching their hue) instead of repeating the ring utilities. Where the ring would be clipped by an `overflow-hidden` parent (e.g. the `CollapsibleSection` header), add `focus-visible:ring-inset`.
- Do not add `outline-hidden` without a replacement ring, since it also removes the global fallback outline. Controls that rely only on the global fallback (Tab buttons, `focus:ring-0`) are acceptable but not preferred.
- Icon-only buttons need `aria-label` (Header, Modal close, Pagination use `sr-only` text).
- Toast: `role='alert'`, container `aria-live='polite'`, keyboard-dismissable (Enter/Space).
- Do not rely on color alone for status: toasts pair a color with a status-specific icon shape (check, x, triangle, i) and message; keep this when adding statuses.
- Toast is focusable (`tabIndex={0}`) and uses `.focus-ring` for its keyboard focus indicator.

## 10. Component recipes

Reuse these before building new UI (`web/src/components/ui`, `web/src/components/layout`).

| Need | Use |
| --- | --- |
| Page shell | `DetailPageLayout` (`PageBackground` + `Header` + back button + `glass-panel` card) |
| Top bar | `Header` (`glass-panel-strong`, `border-x-0 border-t-0`) |
| Tabs | `TabNavigation` / `TabContent` (active: `border-primary-500 text-primary-600 dark:text-primary-400`; inactive: `gray-500`/`gray-400`, hover `gray-700`/`gray-300`) |
| Modal | `Modal` (`glass-panel-strong rounded-2xl shadow-xl`, scrim `black/30`, header divider `gray-200`/`gray-700`) |
| Tall form modal | `SectionedModal` (`Modal` with fixed header and footer around a scrollable body, `h-[90vh]`; panel uses `overflow-clip`, never `overflow-hidden`) |
| Confirm | `ConfirmationDialog` (`danger` / `warning` / `info`) |
| Menu | `DropdownMenu`, `ActionButton` (selected item: `primary-500/10` + `primary-700` light, `primary-400/20` + `primary-200` dark) |
| Section | `CollapsibleSection` (`glass-panel-card`, hover `gray-100/80` / `gray-800/70`); optional `iconPath` draws a decorative `gray-500` / `gray-400` icon before the title |
| Primary action | `.glass-button-primary` + `rounded-lg px-4 py-2 text-sm font-medium` |
| Secondary action | `.glass-interactive .glass-border-subtle` + `rounded-lg px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300` |
| Form field | `.glass-input` (add width, padding, rounding per use), `.glass-checkbox`, `.glass-radio`, `.glass-switch` |
| Feedback | `Toast`/`ToastContainer`, `ErrorMessage`, `EmptyState`, `StatusIcon` (`ui/icons`), `LoadingSpinner` |
| Pagination | `Pagination` (segmented on desktop with `border-gray-300`/`gray-600`, standalone `.glass-interactive` on mobile) |
| Segmented control | `SegmentedToggle` (`.glass-panel` group; selected segment `.glass-button-primary`, others `.glass-interactive`, `.segmented-divider` between segments). Used for the Stats modal tabs and the question history chart switch |
| Charts | `chartGlassStyles` constants (`GLASS_TOOLTIP_*`, `CHART_TEXT_CLASSNAME`, `GLASS_BAR_*`, `PRACTICE_COUNT_BAR_COLOR`, `CHART_AXIS_TICK_MARGIN` / `CHART_X_AXIS_HEIGHT` for line charts without axis lines, `CHART_DOT_RADIUS` / `CHART_ACTIVE_DOT_RADIUS`); `GlassDot` (always-visible line chart point with the bar edge stroke); `GlassTooltipContent` (frosted-dark tooltip body with series swatches, for multi-series charts such as the Stats modal trend tabs); `renderHaloLine` (trend line outlined by a halo line hidden from legend and tooltip, used by the Stats modal trend tabs); `PracticeCountBarChart` (practice count distribution bars with heading and caption, shared by the word and question Stats modals) |

### Icons

All icons are inline outline SVG (`stroke='currentColor'`, `strokeWidth` 1.5, `aria-hidden='true'`), so they follow the text color and the light / dark theme. No icon library is installed; do not add one unless explicitly asked.

Shared icon files live in `web/src/components/ui/icons/`:

| File | Role |
| --- | --- |
| `iconPaths.ts` | `ICON_PATHS` (24×24 path data by name) and the `IconName` type. Add a new icon here, not inline |
| `StatusIcon.tsx` | Illustration for empty, error and result screens: a `h-8 w-8` icon centered in a `h-16 w-16` round `.glass-panel-card` chip. Props: `name`, `tone` (`neutral` / `error` / `warning` / `success`), `className` (spacing, e.g. `mb-4`), `plain` (no chip and a `h-16 w-16` icon; `EmptyState` and `QuizResultHeader` use it) |

Usage:

| Use | Component |
| --- | --- |
| Empty states | `EmptyState` `icon` prop takes an `IconName` (default `empty`). Entity lists use `EntityEmptyState` (`features/shared/components`): `add` when there is no data yet, `search` when a search or quick filter matches nothing |
| Error screens | `StatusIcon` with `tone='error'` (`error`, `failure`) or `tone='warning'` (`warning`) |
| Quiz results | `QuizResultHeader` (`features/shared/components`): a `plain` `success` check mark whose tone follows the score tone (`success` / `warning` / `error`) |
| Tab labels | `TabNavigation` reads `ICON_PATHS.words` / `questions` / `notes`, drawn `h-4 w-4` from `sm` up |

Rules:

- Icons are decorative, never the only carrier of meaning. Keep a title or message next to them.
- Do not use emoji as illustrations. The only emoji left are the accent flags on the pronunciation buttons (they identify the accent).
- Status marks inside text (`✓ Correct`, `✗ Incorrect`) stay plain text glyphs and are colored through the surrounding text color classes.

Extraction rule: if the same glass utility combination appears more than twice, promote it to a shared component, `@layer components` class or Tailwind token.

## 11. Known gaps (for awareness, not yet fixed)

- None currently.
