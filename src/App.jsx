import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import Portada from './pages/Portada.jsx'
import Entrega from './pages/Entrega.jsx'
import PaginaCapitulo from './pages/PaginaCapitulo.jsx'
import ScrollArriba from './components/ScrollArriba.jsx'

// El panel de Abril se descarga aparte: el lector no lo baja.
const Panel = lazy(() => import('./panel/Panel.jsx'))

function App() {
  return (
    <>
      <ScrollArriba />
      <Routes>
        <Route path="/" element={<Portada />} />
        <Route path="/entrega/:n" element={<Entrega />} />
        <Route path="/entrega/:n/capitulo/:c" element={<PaginaCapitulo />} />
        <Route path="/panel/*" element={<Suspense fallback={null}><Panel /></Suspense>} />
        <Route path="/capitulo/:numero" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
