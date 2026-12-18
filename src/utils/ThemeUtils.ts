import type { Theme } from 'src/types'

const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

export const resolveThemePreference = (theme: Theme): Exclude<Theme, 'system'> => {
  if (theme !== 'system') return theme
  return systemDark.matches ? 'dark' : 'light'
}

export const applyThemePreference = (theme: Theme) => {
  const applyTheme = () => {
    const root = document.documentElement
    root.dataset.theme = resolveThemePreference(theme)
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (themeColor)
      themeColor.content = getComputedStyle(root).getPropertyValue('--background-color').trim()
  }

  applyTheme()
  if (theme !== 'system') return

  systemDark.addEventListener('change', applyTheme)
  return () => systemDark.removeEventListener('change', applyTheme)
}
