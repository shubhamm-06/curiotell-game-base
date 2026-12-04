import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import Icons from 'unplugin-icons/vite'

// Builds the fixture page next to the game, from the project root, so Tailwind sees the same sources. Output: _tmp/play-fixture.
export default defineConfig({
  plugins: [react(), tailwindcss(), Icons({ compiler: 'jsx', jsx: 'react', autoInstall: false })],
  base: './',
  logLevel: 'warn',
  build: { outDir: '_tmp/play-fixture', emptyOutDir: true, rollupOptions: { input: 'scripts/play/fixture.html' } }
})
