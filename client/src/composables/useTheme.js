import { ref } from 'vue'

const STORAGE_KEY = 'app-theme'

// localStorage can throw (private mode, blocked storage), so always guard it
const readStored = () => {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'dark' || v === 'light' ? v : null
  } catch (err) {
    return null
  }
}

const systemPrefersDark = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-color-scheme: dark)').matches

const apply = (theme) => {
  document.documentElement.setAttribute('data-theme', theme)
}

// Stored choice wins; otherwise follow the OS setting
const theme = ref(readStored() || (systemPrefersDark() ? 'dark' : 'light'))

/**
 * Call once before mounting the app (see main.js) so the attribute is set
 * before first paint and there is no flash of the wrong theme.
 */
export function initTheme() {
  apply(theme.value)

  // Follow live OS changes only while the user has not made an explicit choice
  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e) => {
      if (readStored() === null) {
        theme.value = e.matches ? 'dark' : 'light'
        apply(theme.value)
      }
    }
    if (mq.addEventListener) mq.addEventListener('change', onChange)
  }
}

export function useTheme() {
  const setTheme = (value) => {
    theme.value = value
    apply(value)
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch (err) {
      // Choice just won't persist
    }
  }

  const toggleTheme = () => setTheme(theme.value === 'dark' ? 'light' : 'dark')

  return { theme, setTheme, toggleTheme }
}
