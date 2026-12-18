import { Theme } from 'src/types'

const SYSTEM_THEME_QUERY = '(prefers-color-scheme: dark)'

export const resolveThemePreference = (theme: Theme): Exclude<Theme, 'system'> => {
  if (theme !== 'system') {
    return theme
  }

  return window.matchMedia(SYSTEM_THEME_QUERY).matches ? 'dark' : 'light'
}

export const applyThemePreference = (theme: Theme) => {
  const mediaQuery = window.matchMedia(SYSTEM_THEME_QUERY)
  const applyTheme = () => {
    const root = document.documentElement
    root.dataset.theme = resolveThemePreference(theme)
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (themeColor)
      themeColor.content = getComputedStyle(root).getPropertyValue('--background-color').trim()
  }

  applyTheme()
  if (theme !== 'system') {
    return undefined
  }

  mediaQuery.addEventListener('change', applyTheme)
  return () => mediaQuery.removeEventListener('change', applyTheme)
}
