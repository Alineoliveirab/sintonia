import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// No GitHub Pages o site fica em /sintonia/; localmente, na raiz.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/sintonia/' : '/',
  plugins: [react(), tailwindcss()],
}))
