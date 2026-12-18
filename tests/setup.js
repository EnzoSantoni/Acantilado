import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// jsdom no implementa scrollTo: se silencia el aviso (los tests que lo miran lo espían).
if (typeof window !== "undefined") window.scrollTo = () => {}
