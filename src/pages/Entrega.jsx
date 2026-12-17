import { Navigate, useParams } from 'react-router'
import { getEntrega } from '../contenido/index.js'

function Entrega() {
  const { n } = useParams()
  const entrega = getEntrega(n)

  if (!entrega) return <Navigate to="/" replace />

  return (
    <main>
      <h1>Entrega {entrega.numero}</h1>
    </main>
  )
}

export default Entrega
