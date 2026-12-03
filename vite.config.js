import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import Icons from 'unplugin-icons/vite'

export default defineConfig({ plugins: [react(), tailwindcss(), Icons({ compiler: 'jsx', jsx: 'react', autoInstall: false })], base: './', build: { rollupOptions: { input: ['index.html', 'preview.html', 'game.html'] } } })
