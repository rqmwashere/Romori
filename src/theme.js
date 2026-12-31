export const THEMES = {
  '2025': { bg: '#f2f4f5', surface: '#ffffff', text: '#1c1e20', muted: '#6e7b85', accent: '#00a2ff', radius: '8px' },
  '2021': { bg: '#f1f3f5', surface: '#ffffff', text: '#393b3d', muted: '#6e7b85', accent: '#00a2ff', radius: '4px' },
  '2018': { bg: '#e6e9ec', surface: '#ffffff', text: '#393b3d', muted: '#767d84', accent: '#00a2ff', radius: '0px' },
  '2016': { bg: '#d9dde1', surface: '#ffffff', text: '#393b3d', muted: '#767d84', accent: '#02b757', radius: '0px' },
  dark:    { bg: '#12101a', surface: '#1f1c2b', text: '#f2f4f5', muted: '#9aa0a6', accent: '#ff2e88', radius: '8px' },
  xmas:    { bg: '#14532d', surface: '#166534', text: '#f0fdf4', muted: '#bbf7d0', accent: '#dc2626', radius: '8px' },
};

export function themeVars(name) {
  const t = THEMES[name] || THEMES['2025'];
  return `:root{--bg:${t.bg};--surface:${t.surface};--text:${t.text};--muted:${t.muted};--accent:${t.accent};--radius:${t.radius}}`;
}