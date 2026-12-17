import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  test: {
    projects: [
      {
        // El sitio: componentes de React en jsdom.
        test: {
          name: 'sitio',
          environment: 'jsdom',
          setupFiles: ['./tests/setup.js'],
          include: ['tests/**/*.test.{js,jsx}'],
          exclude: ['tests/backend/**'],
        },
      },
      {
        // El backend: funciones de Netlify y scripts, en Node puro.
        extends: false,
        test: {
          name: 'backend',
          environment: 'node',
          include: ['tests/backend/**/*.test.js'],
        },
      },
    ],
  },
})
