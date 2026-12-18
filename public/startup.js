// Set the saved theme before first paint.
try {
  const theme = JSON.parse(localStorage.getItem('preferences_storage'))?.state?.theme
  const light = theme === 'light' || (theme === 'system' && matchMedia('(prefers-color-scheme: light)').matches)
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
} catch {
  // Keep the default theme if storage is unavailable.
}
