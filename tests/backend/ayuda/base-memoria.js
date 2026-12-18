// Base de MongoDB en memoria para los tests del backend.
// Uso:
//   const base = crearBaseMemoria()
//   beforeAll(base.iniciar, base.TIMEOUT_INICIO)
//   afterAll(base.cerrar)
//   // en los tests: base.db, base.cliente, base.uri
// La primera corrida baja el binario de MongoDB: por eso el timeout largo.
import { MongoMemoryServer } from 'mongodb-memory-server'
import { MongoClient } from 'mongodb'

export const TIMEOUT_INICIO = 600_000

export function crearBaseMemoria(nombre = 'acantilado-test') {
  const base = {
    servidor: null,
    cliente: null,
    db: null,
    uri: null,
    TIMEOUT_INICIO,
    async iniciar() {
      base.servidor = await MongoMemoryServer.create()
      base.uri = base.servidor.getUri()
      base.cliente = new MongoClient(base.uri)
      await base.cliente.connect()
      base.db = base.cliente.db(nombre)
    },
    async limpiar() {
      if (base.db) await base.db.dropDatabase()
    },
    async cerrar() {
      if (base.cliente) await base.cliente.close()
      if (base.servidor) await base.servidor.stop()
      base.cliente = base.servidor = base.db = null
    },
  }
  return base
}
