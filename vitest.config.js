import { defineConfig } from 'vitest/config'
// Tests need no React, Tailwind or icon plugins. Vite itself resolves import.meta.glob and asset URLs.
export default defineConfig({ test: { environment: 'node', include: ['src/**/*.test.js'] } })
