import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

process.env.NODE_ENV = 'test'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    env: {
      NODE_ENV: 'test',
    },
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.Tests.{ts,tsx}'],
  },
})
