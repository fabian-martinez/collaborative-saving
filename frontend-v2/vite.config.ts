import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5174,
    proxy: {
      '/v2': {
        target: 'http://localhost:3000',
        changeOrigin: true
      },
      '/ledger-entries': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },
  test: {
    environment: 'jsdom',
    env: {
      NODE_ENV: 'test'
    },
    include: ['tests/**/*.{test,spec}.ts'],
    exclude: ['e2e/**', '**/node_modules/**', '**/dist/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,vue}'],
      exclude: [
        'src/main.ts',
        'src/**/*.d.ts',
        'src/**/types.ts',
        'src/**/types/**',
        'src/api/mocks/**',
        'e2e/**',
        '**/*.config.*',
        '**/node_modules/**',
        '**/dist/**'
      ]
    }
  }
})

