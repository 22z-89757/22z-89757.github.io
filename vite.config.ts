import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { staticEntries } from './build/staticEntries.ts'
import { contentFiles } from './src/core/content/source.ts'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    staticEntries(contentFiles),
  ],
})
