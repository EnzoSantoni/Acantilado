import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup, configure } from '@testing-library/react'

// Con la suite completa la máquina se carga (se cargan en paralelo el panel y sus módulos):
// el findBy/waitFor por defecto (1 s) se quedaba corto y el test fallaba de forma intermitente.
configure({ asyncUtilTimeout: 8000 })

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// jsdom no implementa scrollTo: se silencia el aviso (los tests que lo miran lo espían).
if (typeof window !== "undefined") window.scrollTo = () => {}
