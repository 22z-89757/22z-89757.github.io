import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { contentFiles } from './src/core/content/source.ts'
import { validateContent } from './src/core/content/validate.ts'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'validate-content',
      buildStart() {
        validateContent(contentFiles)
      },
    },
  ],
})
