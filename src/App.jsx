import { Navigate, Route, Routes } from 'react-router'

function PaginaProvisoria() {
  return (
    <main>
      <h1>Acantilado</h1>
    </main>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<PaginaProvisoria />} />
      <Route path="/capitulo/:numero" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
