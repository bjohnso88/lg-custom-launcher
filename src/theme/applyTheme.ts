import type { LauncherConfig } from '../config/types';

/** Applies config.theme to the document: CSS variable overrides and background. The launcher is always dark. */
export function applyTheme(theme: LauncherConfig['theme']): void {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(theme?.vars ?? {})) root.style.setProperty(name, value);
  const bg = theme?.background;
  if (bg) {
    const isImage = /^(https?:|\.{0,2}\/|data:)|\.(png|jpe?g|webp|gif)$/i.test(bg);
    root.style.setProperty('--bg', isImage ? `url("${bg}") center / cover no-repeat` : bg);
  }
}
