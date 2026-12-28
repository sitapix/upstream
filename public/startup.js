// Modified by the Upstream project from Hackertab (Apache-2.0).
// Set the saved theme before first paint.
try {
  const theme = localStorage.getItem('upstream-theme')
  const light =
    theme === 'light' || (theme === 'system' && matchMedia('(prefers-color-scheme: light)').matches)
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
} catch {
  // Keep the default theme if storage is unavailable.
}
