import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the build works on GitHub Pages sub-folders and Netlify alike.
  base: './',
  plugins: [react()],
});
