<template>
  <div
    class="app-shell"
    :class="{ 'is-collapsed': isCollapsed, 'is-drawer-open': drawerOpen }"
  >
    <!-- inert while the mobile drawer is off-canvas so hidden links can't take focus -->
    <aside
      class="sidebar"
      aria-label="Primary"
      :inert="isMobile && !drawerOpen"
    >
      <div class="sidebar-brand">
        <div class="brand-mark" aria-hidden="true">{{ brandInitial }}</div>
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
          :aria-label="t(item.labelKey)"
          :title="isCollapsed ? t(item.labelKey) : null"
        >
          <svg
            class="nav-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path v-for="(d, i) in item.icon" :key="i" :d="d" />
          </svg>
          <span class="nav-label">{{ t(item.labelKey) }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <LanguageSwitcher placement="up" :compact="isCollapsed" />
        <button
          type="button"
          class="theme-btn"
          :aria-label="isDark ? t('nav.switchToLight') : t('nav.switchToDark')"
          :aria-pressed="isDark"
          :title="isDark ? t('nav.switchToLight') : t('nav.switchToDark')"
          @click="toggleTheme"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <!-- Moon in light mode (action: go dark), sun in dark mode -->
            <path v-if="!isDark" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            <template v-else>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
            </template>
          </svg>
          <span class="theme-label">{{ t('nav.theme') }}</span>
        </button>
        <ProfileMenu
          placement="up"
          :compact="isCollapsed"
          @show-profile-details="showProfileDetails = true"
          @show-tasks="showTasks = true"
        />
        <!-- Hidden below 1024px: tablet is always collapsed, mobile uses the drawer -->
        <button
          v-if="canToggleCollapse"
          type="button"
          class="collapse-btn"
          :class="{ 'is-flipped': isCollapsed }"
          :aria-label="t('nav.toggleSidebar')"
          :aria-expanded="!isCollapsed"
          :title="t('nav.toggleSidebar')"
          @click="toggleCollapsed"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M11 17l-5-5 5-5" />
            <path d="M18 17l-5-5 5-5" />
          </svg>
        </button>
      </div>
    </aside>

    <!-- Only displayed (via CSS) while the mobile drawer is open -->
    <div class="sidebar-backdrop" @click="drawerOpen = false" />

    <div class="main-column">
      <header class="topbar">
        <button
          type="button"
          class="menu-btn"
          :aria-label="t('nav.openMenu')"
          :aria-expanded="drawerOpen"
          @click="drawerOpen = true"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4 6h16" />
            <path d="M4 12h16" />
            <path d="M4 18h16" />
          </svg>
        </button>
        <h1 class="topbar-title">{{ currentTitle }}</h1>
      </header>
      <FilterBar />
      <main class="main-content">
        <router-view />
      </main>
    </div>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>

<script>
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from './api'
import { useAuth } from './composables/useAuth'
import { useI18n } from './composables/useI18n'
import { useTheme } from './composables/useTheme'
import FilterBar from './components/FilterBar.vue'
import ProfileMenu from './components/ProfileMenu.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'
import LanguageSwitcher from './components/LanguageSwitcher.vue'

// Single source for sidebar items (icon paths are 24x24 stroke paths)
const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.overview', icon: ['M3 3h7v9H3z', 'M14 3h7v5h-7z', 'M14 12h7v9h-7z', 'M3 16h7v5H3z'] },
  { to: '/inventory', labelKey: 'nav.inventory', icon: ['M21 8l-9-5-9 5 9 5 9-5z', 'M3 8v8l9 5 9-5V8', 'M12 13v8'] },
  { to: '/orders', labelKey: 'nav.orders', icon: ['M9 5h6', 'M9 3h6v4H9z', 'M7 5H5v16h14V5h-2', 'M9 12h6', 'M9 16h4'] },
  { to: '/spending', labelKey: 'nav.finance', icon: ['M3 7h18v13H3z', 'M3 7l3-4h12l3 4', 'M16 13h2'] },
  { to: '/demand', labelKey: 'nav.demandForecast', icon: ['M3 17l6-6 4 4 8-8', 'M14 7h7v7'] },
  { to: '/reports', labelKey: 'nav.reports', icon: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M3 20h18'] }
]

const COLLAPSE_KEY = 'sidebar-collapsed'

// localStorage can throw (private mode, blocked storage), so always guard it
const readCollapsedPref = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch (err) {
    return false
  }
}

const writeCollapsedPref = (value) => {
  try {
    localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0')
  } catch (err) {
    // Preference just won't persist
  }
}

// Breakpoints must match the CSS media queries below
const MOBILE_QUERY = '(max-width: 767px)'
const TABLET_QUERY = '(min-width: 768px) and (max-width: 1023px)'

export default {
  name: 'App',
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher
  },
  setup() {
    const { currentUser } = useAuth()
    const { t } = useI18n()
    const { theme, toggleTheme } = useTheme()
    const isDark = computed(() => theme.value === 'dark')
    const showProfileDetails = ref(false)
    const showTasks = ref(false)
    const apiTasks = ref([])

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...currentUser.value.tasks, ...apiTasks.value]
    })

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks()
      } catch (err) {
        console.error('Failed to load tasks:', err)
      }
    }

    const addTask = async (taskData) => {
      try {
        const newTask = await api.createTask(taskData)
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask)
      } catch (err) {
        console.error('Failed to add task:', err)
      }
    }

    const deleteTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const isMockTask = currentUser.value.tasks.some(t => t.id === taskId)

        if (isMockTask) {
          // Remove from mock tasks
          const index = currentUser.value.tasks.findIndex(t => t.id === taskId)
          if (index !== -1) {
            currentUser.value.tasks.splice(index, 1)
          }
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId)
          apiTasks.value = apiTasks.value.filter(t => t.id !== taskId)
        }
      } catch (err) {
        console.error('Failed to delete task:', err)
      }
    }

    const toggleTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const mockTask = currentUser.value.tasks.find(t => t.id === taskId)

        if (mockTask) {
          // Toggle mock task status
          mockTask.status = mockTask.status === 'pending' ? 'completed' : 'pending'
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId)
          const index = apiTasks.value.findIndex(t => t.id === taskId)
          if (index !== -1) {
            apiTasks.value[index] = updatedTask
          }
        }
      } catch (err) {
        console.error('Failed to toggle task:', err)
      }
    }

    // --- Sidebar shell state ---
    const route = useRoute()
    const collapsedPref = ref(readCollapsedPref())
    const drawerOpen = ref(false)

    const mobileMql = window.matchMedia(MOBILE_QUERY)
    const tabletMql = window.matchMedia(TABLET_QUERY)
    const isMobile = ref(mobileMql.matches)
    const isTablet = ref(tabletMql.matches)

    // Collapse interplay: desktop honours the saved preference, tablet is always
    // icon-only, and mobile is never "collapsed" (the drawer always shows labels
    // even if the desktop preference is collapsed).
    const isCollapsed = computed(() => {
      if (isMobile.value) return false
      if (isTablet.value) return true
      return collapsedPref.value
    })
    const canToggleCollapse = computed(() => !isMobile.value && !isTablet.value)

    const toggleCollapsed = () => {
      collapsedPref.value = !collapsedPref.value
      writeCollapsedPref(collapsedPref.value)
    }

    const onMobileChange = (e) => {
      isMobile.value = e.matches
      // Leaving mobile width while the drawer is open would leave a stuck backdrop/scroll lock
      if (!e.matches) drawerOpen.value = false
    }
    const onTabletChange = (e) => { isTablet.value = e.matches }

    // Normalize trailing slashes so '/inventory/' still matches its nav item
    const currentPath = computed(() => route.path.replace(/\/+$/, '') || '/')
    const currentTitle = computed(() => {
      const item = NAV_ITEMS.find(i => i.to === currentPath.value)
      return item ? t(item.labelKey) : ''
    })
    const brandInitial = computed(() => Array.from(t('nav.companyName'))[0] || '')

    // Close the drawer on navigation
    watch(() => route.path, () => { drawerOpen.value = false })
    // Lock body scroll while the drawer is open
    watch(drawerOpen, (open) => { document.body.style.overflow = open ? 'hidden' : '' })

    const onKeydown = (e) => {
      if (e.key === 'Escape') drawerOpen.value = false
    }

    onMounted(() => {
      loadTasks()
      window.addEventListener('keydown', onKeydown)
      mobileMql.addEventListener('change', onMobileChange)
      tabletMql.addEventListener('change', onTabletChange)
    })

    onBeforeUnmount(() => {
      window.removeEventListener('keydown', onKeydown)
      mobileMql.removeEventListener('change', onMobileChange)
      tabletMql.removeEventListener('change', onTabletChange)
      document.body.style.overflow = ''
    })

    return {
      t,
      isDark,
      toggleTheme,
      navItems: NAV_ITEMS,
      isCollapsed,
      isMobile,
      canToggleCollapse,
      toggleCollapsed,
      drawerOpen,
      currentTitle,
      brandInitial,
      showProfileDetails,
      showTasks,
      tasks,
      addTask,
      deleteTask,
      toggleTask
    }
  }
}
</script>

<style>
/* Design tokens. Neutrals/status map to the CLAUDE.md design system (slate + green/blue/yellow/red). */
:root {
  /* Neutrals (slate) */
  --color-bg: #f8fafc;
  --color-surface: #ffffff;
  --color-surface-muted: #f1f5f9;
  --color-border: #e2e8f0;
  --color-border-strong: #cbd5e1;
  --color-text: #0f172a;
  --color-text-secondary: #334155;
  --color-text-muted: #64748b;
  --color-text-subtle: #94a3b8;

  /* Accent */
  --color-accent: #2563eb;
  --color-accent-hover: #1d4ed8;
  --color-accent-soft: #eff6ff;

  /* Status: soft background + strong text pairs */
  --color-success: #059669;  --color-success-soft: #d1fae5;  --color-success-text: #065f46;
  --color-info: #2563eb;     --color-info-soft: #dbeafe;     --color-info-text: #1e40af;
  --color-warning: #d97706;  --color-warning-soft: #fef3c7;  --color-warning-text: #92400e;
  --color-danger: #dc2626;   --color-danger-soft: #fee2e2;   --color-danger-text: #991b1b;

  /* Extra soft/border tones used by alerts and category cards */
  --color-danger-border: #fecaca;   --color-danger-bg: #fef2f2;
  --color-warning-border: #fed7aa;  --color-warning-bg: #fffbeb;
  --color-warning-border-strong: #fcd34d;
  --color-success-border: #a7f3d0;  --color-success-bg: #f0fdf4;
  --color-info-border: #bfdbfe;
  --color-purple-border: #c4b5fd;   --color-purple-bg: #f5f3ff;

  /* Makes native controls (scrollbars, selects, date inputs) match the theme */
  color-scheme: light;

  /* Spacing: 4px base scale */
  --space-1: 0.25rem;  /* 4  */
  --space-2: 0.5rem;   /* 8  */
  --space-3: 0.75rem;  /* 12 */
  --space-4: 1rem;     /* 16 */
  --space-5: 1.25rem;  /* 20 */
  --space-6: 1.5rem;   /* 24 */
  --space-8: 2rem;     /* 32 */
  --space-10: 2.5rem;  /* 40 */
  --space-12: 3rem;    /* 48 */

  /* Radii */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 10px;
  --radius-xl: 14px;
  --radius-full: 999px;

  /* Shadows: keep subtle */
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);
  --shadow-lg: 0 12px 32px rgba(15, 23, 42, 0.12);
  --ring: 0 0 0 3px rgba(37, 99, 235, 0.25);
  --topbar-bg: rgba(248, 250, 252, 0.85);
  --backdrop-bg: rgba(15, 23, 42, 0.4);

  /* Typography */
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 0.9375rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 1.875rem;

  /* Layout */
  --sidebar-w: 240px;
  --sidebar-w-collapsed: 64px;
  --topbar-h: 56px;
  --content-max: 1440px;
  --transition: 150ms ease;

  /* Layers */
  --z-topbar: 100;
  --z-backdrop: 190;
  --z-sidebar: 200;
  --z-dropdown: 1000;
  --z-modal: 2000;
}

/* Dark theme: only color tokens are overridden; everything else is shared.
   Status "soft" backgrounds become deep tinted surfaces and the matching
   "text" tokens become light tints so badges keep readable contrast. */
:root[data-theme='dark'] {
  color-scheme: dark;

  --color-bg: #0b1120;
  --color-surface: #111a2e;
  --color-surface-muted: #1b2740;
  --color-border: #2a3650;
  --color-border-strong: #3b4a68;
  --color-text: #f1f5f9;
  --color-text-secondary: #cbd5e1;
  --color-text-muted: #94a3b8;
  --color-text-subtle: #64748b;

  --color-accent: #60a5fa;
  --color-accent-hover: #93c5fd;
  --color-accent-soft: rgba(96, 165, 250, 0.16);

  --color-success: #34d399;  --color-success-soft: rgba(16, 185, 129, 0.18);  --color-success-text: #6ee7b7;
  --color-info: #60a5fa;     --color-info-soft: rgba(59, 130, 246, 0.2);      --color-info-text: #93c5fd;
  --color-warning: #fbbf24;  --color-warning-soft: rgba(245, 158, 11, 0.18);  --color-warning-text: #fcd34d;
  --color-danger: #f87171;   --color-danger-soft: rgba(239, 68, 68, 0.18);    --color-danger-text: #fca5a5;

  --color-danger-border: rgba(239, 68, 68, 0.4);   --color-danger-bg: rgba(239, 68, 68, 0.1);
  --color-warning-border: rgba(245, 158, 11, 0.4); --color-warning-bg: rgba(245, 158, 11, 0.1);
  --color-warning-border-strong: rgba(245, 158, 11, 0.55);
  --color-success-border: rgba(16, 185, 129, 0.4); --color-success-bg: rgba(16, 185, 129, 0.1);
  --color-info-border: rgba(59, 130, 246, 0.4);
  --color-purple-border: rgba(139, 92, 246, 0.45); --color-purple-bg: rgba(139, 92, 246, 0.12);

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.45);
  --shadow-lg: 0 12px 32px rgba(0, 0, 0, 0.55);
  --ring: 0 0 0 3px rgba(96, 165, 250, 0.35);
  --topbar-bg: rgba(11, 17, 32, 0.85);
  --backdrop-bg: rgba(0, 0, 0, 0.6);
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: var(--font-sans);
  background: var(--color-bg);
  color: var(--color-text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Visible keyboard focus ring everywhere (zero specificity so components can override) */
:where(a, button, select, input, textarea, [tabindex]):focus-visible {
  outline: 2px solid transparent; /* transparent outline is still drawn in forced-colors mode */
  box-shadow: var(--ring);
}

/* ---------- App shell ---------- */

.app-shell {
  display: grid;
  /* minmax(0, 1fr): lets the main column shrink below its content's min width,
     so wide tables scroll inside .table-container instead of stretching the page */
  grid-template-columns: var(--sidebar-w) minmax(0, 1fr);
  min-height: 100vh;
  transition: grid-template-columns var(--transition);
}

.app-shell.is-collapsed {
  grid-template-columns: var(--sidebar-w-collapsed) minmax(0, 1fr);
}

.sidebar {
  /* sticky + 100vh keeps the sidebar pinned while only the main column scrolls */
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh; /* excludes mobile browser chrome; 100vh stays as fallback */
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
  /* Creates a stacking context at 200: dropdowns inside (z 1000) stay above the topbar
     but modals (z 2000, rendered outside the sidebar) still sit above everything */
  z-index: var(--z-sidebar);
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  /* Same height as the topbar so the two bottom borders line up */
  height: var(--topbar-h);
  flex-shrink: 0;
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.brand-mark {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  background: var(--color-text);
  /* Text token flips light in dark mode, so the glyph must use the page bg to stay visible */
  color: var(--color-bg);
  font-weight: 700;
  font-size: var(--text-base);
}

.brand-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}

.brand-name {
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--color-text);
  letter-spacing: -0.01em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.brand-sub {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.sidebar-footer {
  flex-shrink: 0;
  border-top: 1px solid var(--color-border);
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 36px;
  padding: 0 var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition: background var(--transition), color var(--transition);
}

.nav-item:hover {
  background: var(--color-surface-muted);
  color: var(--color-text);
}

.nav-item.is-active {
  background: var(--color-accent-soft);
  color: var(--color-accent);
}

/* Left accent bar: pulled out by the nav's padding so it hugs the sidebar edge */
.nav-item.is-active::before {
  content: '';
  position: absolute;
  left: calc(-1 * var(--space-3));
  top: 6px;
  bottom: 6px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--color-accent);
}

.nav-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.nav-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.collapse-btn,
.menu-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-muted);
  cursor: pointer;
  transition: background var(--transition), color var(--transition);
}

.collapse-btn:hover,
.menu-btn:hover {
  background: var(--color-surface-muted);
  color: var(--color-text);
}

.collapse-btn { width: 100%; }

/* Theme toggle: full-width row with icon + label; label hides when the sidebar is collapsed */
.theme-btn {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: var(--space-2);
  width: 100%;
  height: 36px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  transition: background var(--transition), color var(--transition);
}

.theme-btn:hover {
  background: var(--color-surface-muted);
  color: var(--color-text);
}

.theme-btn svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.is-collapsed .theme-label { display: none; }
.is-collapsed .theme-btn { justify-content: center; padding: 0; }
.menu-btn { width: 36px; flex-shrink: 0; }

.collapse-btn svg,
.menu-btn svg {
  width: 18px;
  height: 18px;
  transition: transform var(--transition);
}

.collapse-btn.is-flipped svg { transform: rotate(180deg); }

/* Collapsed (desktop preference or tablet): icons only, labels become title tooltips */
.is-collapsed .nav-label,
.is-collapsed .brand-text {
  display: none;
}

.is-collapsed .nav-item {
  justify-content: center;
  padding: 0;
}

.is-collapsed .sidebar-brand {
  justify-content: center;
  padding: 0;
}

.main-column {
  display: flex;
  flex-direction: column;
  /* Needed so the grid track's minmax(0, 1fr) actually constrains flex children */
  min-width: 0;
}

.topbar {
  /* Fixed height (not min-height): FilterBar sticks at top: var(--topbar-h) right below it */
  position: sticky;
  top: 0;
  z-index: var(--z-topbar);
  height: var(--topbar-h);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 0 var(--space-8);
  background: var(--topbar-bg);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--color-border);
}

.topbar-title {
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--color-text);
  letter-spacing: -0.01em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.main-content {
  flex: 1;
  width: 100%;
  max-width: var(--content-max);
  margin: 0 auto;
  padding: var(--space-8);
}

/* Hamburger and backdrop only exist for the mobile drawer */
.menu-btn,
.sidebar-backdrop {
  display: none;
}

/* Mobile: sidebar becomes an off-canvas drawer.
   The drawer is position: fixed so it leaves the grid flow; the main column takes the full width.
   Labels always show in the drawer because JS never applies .is-collapsed on mobile. */
@media (max-width: 767px) {
  .app-shell,
  .app-shell.is-collapsed {
    grid-template-columns: minmax(0, 1fr);
  }

  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    width: var(--sidebar-w);
    max-width: 85vw;
    transform: translateX(-100%);
    transition: transform var(--transition);
  }

  .is-drawer-open .sidebar {
    transform: none;
    box-shadow: var(--shadow-lg);
  }

  .menu-btn {
    display: inline-flex;
  }

  .is-drawer-open .sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    /* Sits just under the sidebar (200) but over the sticky topbar (100) */
    z-index: var(--z-backdrop);
    background: var(--backdrop-bg);
  }

  .topbar {
    padding: 0 var(--space-4);
  }

  .main-content {
    padding: var(--space-4);
  }
}

/* ---------- Shared page classes used by views ---------- */

.page-header {
  margin-bottom: var(--space-6);
}

.page-header h2 {
  font-size: var(--text-2xl);
  font-weight: 700;
  color: var(--color-text);
  margin-bottom: var(--space-1);
  letter-spacing: -0.025em;
}

.page-header p {
  color: var(--color-text-muted);
  font-size: var(--text-base);
}

.stats-grid {
  display: grid;
  /* 240px floor lets four stat cards share a row at 1440; min(..., 100%) keeps one column from overflowing on phones */
  grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
  gap: var(--space-5);
  margin-bottom: var(--space-6);
}

.stat-card {
  background: var(--color-surface);
  padding: var(--space-5);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  transition: border-color var(--transition), box-shadow var(--transition);
}

.stat-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
}

.stat-label {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-2);
}

.stat-value {
  font-size: var(--text-3xl);
  font-weight: 700;
  color: var(--color-text);
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
}

.stat-card.warning .stat-value {
  color: var(--color-warning);
}

.stat-card.success .stat-value {
  color: var(--color-success);
}

.stat-card.danger .stat-value {
  color: var(--color-danger);
}

.stat-card.info .stat-value {
  color: var(--color-info);
}

.card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  margin-bottom: var(--space-5);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.card-title {
  font-size: var(--text-lg);
  font-weight: 700;
  color: var(--color-text);
  letter-spacing: -0.025em;
}

.table-container {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

thead {
  background: var(--color-bg);
  border-top: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
}

th {
  text-align: left;
  padding: var(--space-3);
  font-weight: 600;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

td {
  padding: var(--space-3);
  border-top: 1px solid var(--color-surface-muted);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

tbody tr {
  transition: background-color var(--transition);
}

tbody tr:hover {
  background: var(--color-bg);
}

.badge {
  display: inline-block;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-full);
  white-space: nowrap;
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.badge.success,
.badge.increasing {
  background: var(--color-success-soft);
  color: var(--color-success-text);
}

.badge.warning,
.badge.medium {
  background: var(--color-warning-soft);
  color: var(--color-warning-text);
}

.badge.danger,
.badge.decreasing,
.badge.high {
  background: var(--color-danger-soft);
  color: var(--color-danger-text);
}

.badge.info,
.badge.low {
  background: var(--color-info-soft);
  color: var(--color-info-text);
}

/* Neutral: "stable" is not a status colour, so use slate instead of the old indigo */
.badge.stable {
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
}

.loading {
  text-align: center;
  padding: var(--space-12);
  color: var(--color-text-muted);
  font-size: var(--text-base);
}

.error {
  background: var(--color-danger-soft);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger-text);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  margin: var(--space-4) 0;
  font-size: var(--text-base);
}
</style>
