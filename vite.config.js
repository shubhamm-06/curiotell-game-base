import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import Icons from 'unplugin-icons/vite'

// The game is the only page: it opens at "/" and builds to dist/index.html.
export default defineConfig({ plugins: [react(), tailwindcss(), Icons({ compiler: 'jsx', jsx: 'react', autoInstall: false })], base: './' })
