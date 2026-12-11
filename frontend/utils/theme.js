const themes = ['Light', 'Dark', 'System']

export function getSavedTheme() {
  const savedTheme = localStorage.getItem('lifesyncTheme')
  return themes.includes(savedTheme) ? savedTheme : 'Light'
}

export function applyTheme(theme) {
  const selectedTheme =
    theme === 'System'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'Dark'
        : 'Light'
      : theme

  document.documentElement.setAttribute(
    'data-theme',
    selectedTheme.toLowerCase()
  )
}
