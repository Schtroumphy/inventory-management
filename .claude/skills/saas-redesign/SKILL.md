---
name: saas-redesign
description: Redesign a Vue 3 + vue-router application's UI into a modern SaaS-style interface with a collapsible left vertical sidebar (replacing a top nav bar), design tokens, consistent spacing, and a polished professional look. Use when asked to redesign/modernize the UI, add sidebar navigation, make the app look like a SaaS product, or unify spacing and styling.
---

# SaaS Redesign for Vue 3 Apps

Turn a Vue 3 app with a top navigation bar into a clean SaaS layout: a left sidebar for navigation, a slim top bar, and a token-driven visual system. This changes **presentation only**. Data flow, API calls, routing behaviour, and business logic stay exactly as they are.

Reference files in this skill:
- `references/tokens.css`: the design tokens to paste into the global stylesheet
- `references/layout-shell.md`: the root-component skeleton, layout CSS, nav item and responsive patterns
- `references/checklist.md`: verification checklist (run it before reporting done)

## Visual direction (default)

- Light theme with slate neutrals: text `#0f172a`, muted `#64748b`, borders `#e2e8f0`, page background `#f8fafc`, and white surfaces.
- One accent color (blue `#2563eb`). Status colors are green, blue, amber, and red, each in a soft-background + dark-text pair.
- Flat and calm: 1px borders instead of heavy shadows, 8 to 12px radii, and generous whitespace.
- No emojis anywhere in the UI. Icons are inline SVG with a 1.5 to 2px stroke (Heroicons/Lucide style), drawn as `currentColor`.
- If the project defines its own design system (check CLAUDE.md, README, existing global CSS), map the tokens to those values instead of the defaults.

## Workflow

### 1. Audit (read-only)
Find and note:
- The root layout component (usually `src/App.vue`) and where the nav markup lives
- The router config (`src/main.js` or `src/router/*`): routes, any `meta` titles, and which routes are actually registered
- Where global styles live (unscoped `<style>` in App.vue, `src/style.css`, `main.css`) and the **shared utility classes** views depend on (`.card`, `.page-header`, `.stats-grid`, `.badge`, tables)
- Every `position: sticky|fixed` element and its `top` offset. Offsets that encode the old header height (e.g. `top: 70px`) **will break** after the change.
- z-index layers (dropdowns, modals, toasts), so the new sidebar and drawer slot in correctly
- i18n: how nav labels are translated (`t('nav.x')`), plus any hard-coded labels
- Components living in the header (user menu, language switcher, search) that need a new home

### 2. Tokens first
Add `references/tokens.css` as `:root` custom properties in the global stylesheet. Then rewrite the **global** shared classes to use tokens (colors, spacing, radii, font sizes). Keep class names unchanged so views keep working. Spacing comes only from the 4px scale (`--space-1` … `--space-12`).

### 3. Layout shell
Replace the top header with the shell from `references/layout-shell.md`:
- `.app-shell`: CSS grid `var(--sidebar-w) 1fr`, full viewport height
- `aside.sidebar`: brand at the top, nav in the middle (scrolls if long), and utility controls (language, user menu) at the bottom. Sticky, `height: 100vh`.
- `.main-column`: a sticky `.topbar` with a **fixed** `height: var(--topbar-h)` (not `min-height`, because other sticky offsets depend on it) showing the page title from the current route, followed by `main.main-content` with a max width and consistent padding
- A global filter bar goes directly under the topbar as its own sticky strip at `top: var(--topbar-h)`, z-index just below the topbar (90). On mobile, make it static so it doesn't eat the viewport.
- Move header-resident components into the sidebar footer or the top bar. Reuse them rather than rewriting them. Dropdown components moved into the sidebar footer need two props:
  - `placement` (`'down'` | `'up'`): open upward from the footer.
  - `compact` (boolean): an icon/avatar-only trigger when collapsed.
  
  Anchor the menu to the **left** edge. A right-anchored menu clips against a 64px sidebar. Default the props to the old behaviour so other usages still work.
- Page titles: the topbar title duplicates each view's `.page-header h2`. Keep the topbar title small (a section label) or hide it at ≥1024px. Don't delete view headers.

### 4. Nav items
- Build from a single array (`{ to, labelKey, icon }`) rendered with `v-for` keyed by `to`. Use router routes if they have usable meta.
- Each item uses `<router-link>` with an inline SVG icon, a label, and `exact-active-class` for `/` (root) and `active-class` for the others. vue-router sets `aria-current="page"` automatically.
- Active state: accent-soft background, accent text, and a 3px accent bar on the left. Hover state: subtle neutral background.
- Collapsed state: hide labels, centre icons, and show the label as a `title` attribute (tooltip).
- Replace hard-coded labels with i18n keys if the app is translated (add keys for every locale).

### 5. Responsive behaviour
Breakpoints (use exactly these media queries in CSS and in `matchMedia`):
- **Desktop, `(min-width: 1024px)`**: expanded sidebar (240px), user-collapsible to 64px. Persist the preference in `localStorage` inside try/catch.
- **Tablet, `(min-width: 768px) and (max-width: 1023px)`**: icons only, forced. Hide the collapse toggle (`v-if`).
- **Mobile, `(max-width: 767px)`**: the sidebar is an off-canvas drawer (`transform: translateX(-100%)`) opened by a hamburger button in the top bar. Add a backdrop. Close it on route change (`watch(() => route.path)`), on backdrop click, and on Esc. Lock body scroll while it's open, and restore it on close and unmount. Make the closed drawer `inert` so its hidden links can't take focus. Always show labels in the drawer.

Drive collapse from **one** computed value so the CSS has a single `.is-collapsed` rule set (no duplicated media-query copy):
```js
const isCollapsed = computed(() => isMobile.value ? false : isTablet.value ? true : collapsedPref.value)
```
`isMobile` and `isTablet` are refs updated by `matchMedia` change listeners. Remove the listeners in `onBeforeUnmount`.

**Overflow-proofing (the sidebar shrinks the content area, which breaks grids that used to fit):**
- Use `minmax(0, 1fr)` instead of bare `1fr` in grid templates. Give flex children `min-width: 0`.
- Wrap fixed grid minimums: `repeat(auto-fit, minmax(min(240px, 100%), 1fr))`.
- Side-by-side chart grids should stack below about 1280px when the expanded sidebar leaves too little room.
- Wide tables and charts with nowrap labels scroll inside their own container (`overflow-x: auto`), never the page.
- Confirm there's no page-level horizontal scroll at 390px with the script in the checklist. Screenshots alone miss this.

### 6. Polish pass
- Page header: title (`--text-2xl`, 700, tight letter-spacing) plus muted subtitle, `--space-6` below.
- Cards: white, 1px border, `--radius-lg`, `--space-5`/`--space-6` padding, header separated by a border.
- Stat cards: label (xs, uppercase, muted, letter-spaced), value (2xl to 3xl, tabular-nums).
- Tables: sticky-free, uppercase xs muted headers, `--space-3` cell padding, row hover, numeric columns right-aligned with `tabular-nums`.
- Badges: pill, xs, 600 weight, soft background + dark text from the status tokens.
- Buttons and inputs: consistent height (36px), `--radius-md`, a visible `:focus-visible` ring (`--ring`).
- Grids: use `gap: var(--space-5)` or `var(--space-6)` everywhere. Remove ad-hoc margins between siblings.
- Only touch a view's scoped styles where they override or fight the shared classes. Common cases: a scoped `.card-header` that double-pads, or a view that redefines `.card` or `.stat-card`. Align those to tokens or delete the override. Don't rewrite views wholesale.
- Icon-only controls (collapsed nav items, hamburger, collapse toggle) need `aria-label` or `title`.

### 7. Guardrails
- Do not change API calls, stores/composables logic, computed data, routes, or i18n string values (adding keys is fine).
- Keep existing component props and events intact. If a dropdown now sits in the sidebar footer, make it open upward or sideways via a prop or a CSS modifier.
- Re-check every sticky offset and z-index from the audit. Layers: modals 2000, dropdowns 1000, sidebar 200, backdrop 190, topbar 100, filter bar 90. The sidebar's z-index creates a stacking context. Dropdowns inside it are therefore capped at 200 relative to the page, which is fine as long as modals render outside the sidebar.
- Comment any non-obvious layout logic (grid tricks, why an offset exists, drawer/collapse interplay).
- Respect project rules in CLAUDE.md. For example, if `.vue` edits must go through a specific subagent, delegate to it and pass along this skill's guidance and the reference files.

### 8. Verify
Run through `references/checklist.md` with the app running: Playwright screenshots of every route at 1440, 1023, and 390px, console errors, filters still working, collapse persistence, the mobile drawer, and dropdown/modal layering. Fix anything that fails before reporting. Report what was checked and any remaining issues.

Playwright tips:
- Run navigate and screenshot calls **sequentially**, never batched in parallel. Otherwise screenshots can capture the wrong page.
- To check several exact widths cheaply, a temporary local harness page of `<iframe>`s sized to each width works, because media queries and `matchMedia` respond to the iframe viewport. Delete it afterwards.
- Accessibility snapshots of data-heavy pages are large. Prefer screenshots plus targeted `browser_evaluate` checks.

## Lessons from review (apply during Polish and Verify)

- Use `height: 100vh; height: 100dvh;` for fixed drawers so mobile browser toolbars do not clip the footer.
- Icon-only controls and the collapsed nav need an unconditional `aria-label` (translated), and decorative SVGs need `aria-hidden="true"`. Associate every filter `<label>` with its `<select>` via `for`/`id`.
- In compact (64px) footers, give avatars `flex-shrink: 0` and reduce trigger padding, otherwise circles squash into ovals.
- Focus rings: use `outline: 2px solid transparent` plus a box-shadow so forced-colors mode still draws a ring; use `inset` shadows inside `overflow: hidden` menus.
- Normalize trailing slashes (`route.path.replace(/\/+$/, '') || '/'`) when mapping the route to a page title. In `<script setup>`, remember `.value` on computed refs.
- Keep all modals on the same z-index layer token, and replace `:key="index"` or leftover `console.log` calls you find while touching a view.
- Out of scope but worth flagging to the user: keyboard activation of dropdown items (they use `mousedown`) and drawer focus management.
