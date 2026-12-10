# Verification checklist

Run with the app's dev server(s) up. Use Playwright MCP tools when available.

## Visual
- [ ] Every route screenshotted at 1440px (desktop), 1023px (tablet) and 390px (mobile) widths
- [ ] Sidebar shows brand, all nav items with icons, footer controls; the active item is highlighted on each route
- [ ] Top bar shows the current page title; filters/global controls fit without wrapping awkwardly at 1440px
- [ ] No horizontal page scroll at 390px on every route. Check with `browser_evaluate`:
      ```js
      () => ({ sw: document.documentElement.scrollWidth, vw: innerWidth,
        wide: [...document.querySelectorAll('body *')]
          .filter(el => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest('[style*="overflow"], .table-container, .chart-container'))
          .slice(0, 10).map(el => el.className || el.tagName) })
      ```
- [ ] Spacing is consistent between page header, stat grid, and cards on every page
- [ ] No emojis introduced; all icons are SVG

## Behaviour
- [ ] Clicking each nav item navigates, and the active state follows
- [ ] Collapse toggle works and the preference survives a reload
- [ ] At 1024px the sidebar is expanded. At 1023px it's icon-only, the collapse toggle is hidden, and the nav items show tooltips.
- [ ] At 390px the hamburger opens the drawer; backdrop click, Esc, and navigating all close it
- [ ] Drawer shows labels even when the saved desktop preference is collapsed. The closed drawer is `inert` (Tab doesn't reach hidden links), and body scroll is restored on close.
- [ ] Global filters still change the data shown (spot-check one page)
- [ ] User menu / language dropdowns open fully visible (not clipped by the sidebar) and above content
- [ ] A detail modal opens above the sidebar and top bar
- [ ] Switching language updates nav labels; longer labels (e.g. Japanese) don't overflow

## Code
- [ ] No console errors or Vue warnings on any route
- [ ] No sticky offset still references the old header height
- [ ] No API, composable, or routing logic changed
- [ ] Non-obvious layout logic has comments
