import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Relative paths, so the site works from a subfolder such as GitHub Pages.
  base: './',
  plugins: [react()],
})
