import type { LauncherConfig } from '../config/types';

/** Applies config.theme to the document: preset, CSS variable overrides, background. */
export function applyTheme(theme: LauncherConfig['theme']): void {
  const root = document.documentElement;
  root.dataset.preset = theme?.preset ?? 'dark';
  for (const [name, value] of Object.entries(theme?.vars ?? {})) root.style.setProperty(name, value);
  const bg = theme?.background;
  if (bg) {
    const isImage = /^(https?:|\.{0,2}\/|data:)|\.(png|jpe?g|webp|gif)$/i.test(bg);
    root.style.setProperty('--bg', isImage ? `url("${bg}") center / cover no-repeat` : bg);
  }
}
