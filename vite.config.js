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
  server: {
    // En desarrollo no corren las funciones de Netlify: /api va al sitio de prueba (base de prueba).
    proxy: {
      '/api': {
        target: 'https://dev--acantilado.netlify.app',
        changeOrigin: true,
      },
    },
  },
  test: {
    projects: [
      {
        // El sitio: componentes de React en jsdom.
        test: {
          name: 'sitio',
          testTimeout: 20000,
          environment: 'jsdom',
          setupFiles: ['./tests/setup.js'],
          // Respuestas reales de la API sobre una base en memoria (ver el archivo).
          globalSetup: ['./tests/ayuda/global-api-real.js'],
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
