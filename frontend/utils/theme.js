export const DEFAULT_APPEARANCE = Object.freeze({
  theme: 'Light',
  accentColor: 'Terracotta',
  layout: 'Comfortable',
  sidebarMode: 'Expanded',
  fontSize: 'Medium',
})

const validOptions = {
  theme: ['Light', 'Dark', 'System'],
  accentColor: ['Terracotta', 'Blue', 'Green', 'Purple', 'Orange'],
  layout: ['Comfortable', 'Compact'],
  sidebarMode: ['Expanded', 'Compact'],
  fontSize: ['Small', 'Medium', 'Large'],
}

export function normalizeAppearance(value = {}) {
  return Object.fromEntries(
    Object.entries(DEFAULT_APPEARANCE).map(([key, fallback]) => [
      key,
      validOptions[key].includes(value?.[key]) ? value[key] : fallback,
    ])
  )
}

export function applyAppearance(value = {}) {
  const appearance = normalizeAppearance(value)
  const selectedTheme = appearance.theme === 'System'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches ? 'Dark' : 'Light'
    : appearance.theme

  const root = document.documentElement
  root.dataset.theme = selectedTheme.toLowerCase()
  root.dataset.accent = appearance.accentColor.toLowerCase()
  root.dataset.layout = appearance.layout.toLowerCase()
  root.dataset.sidebar = appearance.sidebarMode.toLowerCase()
  root.dataset.fontSize = appearance.fontSize.toLowerCase()
}
