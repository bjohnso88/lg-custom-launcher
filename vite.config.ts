import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// Shown in the launcher's info panel. Releases set APP_VERSION (see release.yml).
const version = process.env.APP_VERSION || JSON.parse(readFileSync('package.json', 'utf8')).version;

/**
 * webOS loads apps from file://, where Chromium refuses ES module scripts
 * (origin "null" fails the CORS check). So we emit one classic IIFE bundle
 * and rewrite the <script type="module"> tag Vite injects into a plain one.
 */
function classicScript(): Plugin {
  return {
    name: 'webos-classic-script',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml(html) {
      return html
        .replace(/<script type="module" crossorigin src=/g, '<script defer src=')
        .replace(/ crossorigin/g, '');
    },
  };
}

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [react(), classicScript()],
  build: {
    // webOS 5.x (2020 models, e.g. CX) ships a Chromium 68-based web engine.
    target: 'chrome68',
    outDir: 'dist',
    assetsInlineLimit: 0,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'assets/app.js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
  test: {
    environment: 'jsdom',
  },
} as import('vite').UserConfig & { test: unknown });
