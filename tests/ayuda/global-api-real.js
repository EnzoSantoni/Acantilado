// Prepara, una vez por corrida, las respuestas REALES de la API (los handlers de
// netlify/functions/*) sobre una base en memoria cargada con migrar(db). El driver de mongodb
// no corre dentro de jsdom, así que esto pasa acá, en Node, y los tests del sitio las reciben
// ya serializadas con inject('apiReal').
import { MongoClient } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { armarCapitulo } from '../../netlify/functions/capitulo.js'
import { armarEntrega } from '../../netlify/functions/entrega.js'
import { armarPortada } from '../../netlify/functions/portada.js'
import { migrar } from '../../scripts/migrar-a-base.mjs'

export default async function setup(project) {
  let servidor
  let cliente
  try {
    servidor = await MongoMemoryServer.create()
    cliente = new MongoClient(servidor.getUri())
    await cliente.connect()
    const db = cliente.db('acantilado-test-sitio')
    await migrar(db)
    const ahora = new Date()
    const respuestas = {
      '/api/portada': await armarPortada(db, ahora),
      '/api/entregas/1': await armarEntrega(db, 1, ahora),
      '/api/entregas/2': await armarEntrega(db, 2, ahora),
      '/api/entregas/99': await armarEntrega(db, 99, ahora),
    }
    for (const c of [1, 2, 3, 9]) {
      respuestas[`/api/entregas/1/capitulos/${c}`] = await armarCapitulo(db, 1, c, ahora)
    }
    // JSON ida y vuelta: lo que viaja es lo mismo que viajaría por la red. null = 404.
    project.provide('apiReal', { respuestas: JSON.parse(JSON.stringify(respuestas)) })
  } catch (err) {
    project.provide('apiReal', { error: String(err?.message ?? err) })
  } finally {
    await cliente?.close().catch(() => {})
    await servidor?.stop().catch(() => {})
  }
}
