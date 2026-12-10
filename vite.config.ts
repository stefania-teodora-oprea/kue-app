import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Relative base './' ensures the app works seamlessly on both localhost and GitHub Pages subpaths
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
