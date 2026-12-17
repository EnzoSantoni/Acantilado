import { Navigate, Route, Routes } from 'react-router'
import Portada from './pages/Portada.jsx'
import Entrega from './pages/Entrega.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Portada />} />
      <Route path="/entrega/:n" element={<Entrega />} />
      <Route path="/capitulo/:numero" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
