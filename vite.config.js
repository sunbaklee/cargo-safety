import { defineConfig } from 'vite';

// Relative base so the same build works on GitHub Pages (/cargo-safety/) and inside the Capacitor app.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', emptyOutDir: true },
});
