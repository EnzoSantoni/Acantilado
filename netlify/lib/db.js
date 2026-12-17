import { MongoClient } from 'mongodb'

// Una sola conexión por instancia de la función: el cliente y la promesa de
// conexión viven en el módulo (fuera del handler) y se reutilizan entre
// invocaciones. Nunca se cierra la conexión al terminar un pedido.
const crearClienteReal = (uri) => new MongoClient(uri)

let fabrica = crearClienteReal
let cliente = null
let conexion = null

function leerUri() {
  const uri = process.env.MONGODB_URI
  if (!uri || !uri.trim()) {
    throw new Error(
      'Falta la variable de entorno MONGODB_URI: hay que cargarla en el panel de Netlify (Production y Branch deploys).',
    )
  }
  return uri
}

/** Devuelve el cliente ya conectado, creándolo la primera vez. */
export function getCliente() {
  if (!conexion) {
    const uri = leerUri()
    cliente = fabrica(uri)
    const intento = cliente.connect().then(() => cliente)
    conexion = intento
    // Si falla, se descarta para que el próximo pedido pueda reintentar.
    intento.catch(() => {
      if (conexion === intento) {
        conexion = null
        cliente = null
      }
    })
  }
  return conexion
}

/** Devuelve la base (la del string de conexión) lista para usar. */
export async function getDb() {
  const c = await getCliente()
  return c.db()
}

/**
 * Solo para tests: reemplaza la fábrica del cliente (por ejemplo, por un
 * mock del driver) y descarta cualquier conexión guardada.
 */
export function _usarFabrica(nueva) {
  fabrica = nueva
  cliente = null
  conexion = null
}

/** Solo para tests: vuelve al cliente real y descarta la conexión guardada. */
export function _resetear() {
  fabrica = crearClienteReal
  cliente = null
  conexion = null
}
