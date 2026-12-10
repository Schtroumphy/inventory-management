# Layout shell reference

## Root component template (App.vue)

```vue
<template>
  <div class="app-shell" :class="{ 'is-collapsed': collapsed, 'is-drawer-open': drawerOpen }">
    <aside class="sidebar" aria-label="Primary">
      <div class="sidebar-brand">
        <div class="brand-mark" aria-hidden="true">C</div>
        <div class="brand-text">
          <span class="brand-name">{{ t('nav.companyName') }}</span>
          <span class="brand-sub">{{ t('nav.subtitle') }}</span>
        </div>
      </div>

      <nav class="sidebar-nav">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          :exact-active-class="item.to === '/' ? 'is-active' : ''"
          :active-class="item.to === '/' ? '' : 'is-active'"
          :title="collapsed ? t(item.labelKey) : null"
        >
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path v-for="(d, i) in item.icon" :key="i" :d="d" />
          </svg>
          <span class="nav-label">{{ t(item.labelKey) }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <!-- existing header-resident components move here -->
        <LanguageSwitcher />
        <UserMenu />
        <button class="collapse-btn" @click="toggleCollapsed" :aria-label="t('nav.toggleSidebar')">...</button>
      </div>
    </aside>

    <!-- Backdrop only rendered/visible for the mobile drawer -->
    <div class="sidebar-backdrop" @click="drawerOpen = false" />

    <div class="main-column">
      <header class="topbar">
        <button class="menu-btn" @click="drawerOpen = true" :aria-label="t('nav.openMenu')">...</button>
        <h1 class="topbar-title">{{ currentTitle }}</h1>
        <!-- global controls (filters, search) -->
      </header>
      <main class="main-content"><router-view /></main>
    </div>
  </div>
</template>
```

## Script essentials

```js
const route = useRoute()
const collapsedPref = ref(readPref())  // localStorage, wrapped in try/catch
const drawerOpen = ref(false)
const isMobile = ref(false), isTablet = ref(false)
const mqMobile = matchMedia('(max-width: 767px)')
const mqTablet = matchMedia('(min-width: 768px) and (max-width: 1023px)')
const syncMq = () => { isMobile.value = mqMobile.matches; isTablet.value = mqTablet.matches }
// Single source of truth for collapse: the drawer always shows labels, tablet is forced to icons
const collapsed = computed(() => isMobile.value ? false : isTablet.value ? true : collapsedPref.value)
onMounted(() => { syncMq(); mqMobile.addEventListener('change', syncMq); mqTablet.addEventListener('change', syncMq) })
onBeforeUnmount(() => { mqMobile.removeEventListener('change', syncMq); mqTablet.removeEventListener('change', syncMq); document.body.style.overflow = '' })
// In the template: <aside class="sidebar" :inert="isMobile && !drawerOpen"> so hidden links can't take focus
watch(() => route.path, () => { drawerOpen.value = false })   // close drawer on navigation
const onKey = e => { if (e.key === 'Escape') drawerOpen.value = false }
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
watch(drawerOpen, open => { document.body.style.overflow = open ? 'hidden' : '' })
```

## Layout CSS

```css
.app-shell {
  display: grid;
  grid-template-columns: var(--sidebar-w) minmax(0, 1fr); /* minmax(0,..) stops wide tables forcing overflow */
  min-height: 100vh;
  transition: grid-template-columns var(--transition);
}
.app-shell.is-collapsed { grid-template-columns: var(--sidebar-w-collapsed) minmax(0, 1fr); }

.sidebar {
  position: sticky; top: 0; height: 100vh;
  display: flex; flex-direction: column;
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
  z-index: var(--z-sidebar);
}
.sidebar-nav { flex: 1; overflow-y: auto; padding: var(--space-3); display: flex; flex-direction: column; gap: var(--space-1); }
.sidebar-footer { border-top: 1px solid var(--color-border); padding: var(--space-3); display: flex; flex-direction: column; gap: var(--space-2); }

.nav-item {
  position: relative; display: flex; align-items: center; gap: var(--space-3);
  height: 36px; padding: 0 var(--space-3); border-radius: var(--radius-md);
  color: var(--color-text-muted); font-size: var(--text-sm); font-weight: 500; text-decoration: none;
}
.nav-item:hover { background: var(--color-surface-muted); color: var(--color-text); }
.nav-item.is-active { background: var(--color-accent-soft); color: var(--color-accent); }
.nav-item.is-active::before { /* left accent bar */
  content: ''; position: absolute; left: calc(-1 * var(--space-3)); top: 6px; bottom: 6px;
  width: 3px; border-radius: 0 3px 3px 0; background: var(--color-accent);
}
.nav-item:focus-visible { outline: none; box-shadow: var(--ring); }
.nav-icon { width: 18px; height: 18px; flex-shrink: 0; }

.is-collapsed .nav-label, .is-collapsed .brand-text { display: none; }
.is-collapsed .nav-item { justify-content: center; padding: 0; }

.main-column { display: flex; flex-direction: column; min-width: 0; }
.topbar {
  position: sticky; top: 0; z-index: var(--z-topbar);
  height: var(--topbar-h); /* fixed, not min-height: the filter bar's sticky top depends on it */ display: flex; align-items: center; gap: var(--space-4);
  padding: 0 var(--space-8);
  background: rgba(248, 250, 252, 0.85); backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--color-border);
}
.main-content { width: 100%; max-width: var(--content-max); margin: 0 auto; padding: var(--space-8); }

.menu-btn { display: none; }

/* Tablet needs no CSS copy of the collapsed rules: the isCollapsed computed in
   the script forces `.is-collapsed` on the shell between 768 and 1023px. */
.sidebar-backdrop { display: none; } /* always in the DOM; only shown on mobile when open */

/* Mobile: off-canvas drawer */
@media (max-width: 767px) {
  .app-shell { grid-template-columns: minmax(0, 1fr); }
  .sidebar {
    position: fixed; left: 0; top: 0; width: var(--sidebar-w);
    transform: translateX(-100%); transition: transform var(--transition);
  }
  .is-drawer-open .sidebar { transform: none; }
  /* restore labels inside the drawer even if the desktop preference is collapsed */
  .menu-btn { display: inline-flex; }
  .is-drawer-open .sidebar-backdrop {
    display: block; position: fixed; inset: 0; z-index: var(--z-backdrop);
    background: rgba(15, 23, 42, 0.4);
  }
  .topbar, .main-content { padding-left: var(--space-4); padding-right: var(--space-4); }
}
```

## Icon paths (24x24, stroke)

| Use | Path(s) |
|---|---|
| Overview / dashboard | `M3 3h7v9H3z`, `M14 3h7v5h-7z`, `M14 12h7v9h-7z`, `M3 16h7v5H3z` |
| Inventory / box | `M21 8l-9-5-9 5 9 5 9-5z`, `M3 8v8l9 5 9-5V8`, `M12 13v8` |
| Orders / clipboard | `M9 5h6`, `M9 3h6v4H9z`, `M7 5H5v16h14V5h-2`, `M9 12h6`, `M9 16h4` |
| Finance / wallet | `M3 7h18v13H3z`, `M3 7l3-4h12l3 4`, `M16 13h2` |
| Forecast / trend | `M3 17l6-6 4 4 8-8`, `M14 7h7v7` |
| Reports / chart | `M4 20V10`, `M10 20V4`, `M16 20v-7`, `M3 20h18` |
| Menu | `M4 6h16`, `M4 12h16`, `M4 18h16` |
| Collapse (chevrons left) | `M11 17l-5-5 5-5`, `M18 17l-5-5 5-5` |
