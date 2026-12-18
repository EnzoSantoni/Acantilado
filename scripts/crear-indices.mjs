// Crea los índices de la base de Acantilado (ver docs/backend.md).
// Se corre una vez por base: `MONGODB_URI=... node scripts/crear-indices.mjs`.
// Es idempotente: cada índice tiene nombre fijo y las mismas opciones siempre,
// así que correrlo de nuevo no falla ni duplica nada.
import { pathToFileURL } from 'node:url'
import { MongoClient } from 'mongodb'

// Una lista por colección: { clave, opciones }.
export const INDICES = {
  entregas: [{ clave: { numero: 1 }, opciones: { name: 'numero_unico', unique: true } }],
  capitulos: [
    { clave: { numero: 1 }, opciones: { name: 'numero_unico', unique: true } },
    // Capítulos de una entrega, en orden.
    { clave: { entrega: 1, numero: 1 }, opciones: { name: 'entrega_numero' } },
  ],
  versiones: [
    // Historial de un capítulo, de la más nueva a la más vieja.
    { clave: { capitulo: 1, guardada: -1 }, opciones: { name: 'capitulo_guardada' } },
  ],
  comentarios: [
    // Comentarios aprobados de un capítulo.
    { clave: { capitulo: 1, estado: 1, creado: 1 }, opciones: { name: 'capitulo_estado_creado' } },
    // Cola del panel (pendientes) y destacados de la portada.
    { clave: { estado: 1, creado: -1 }, opciones: { name: 'estado_creado' } },
  ],
  lugares: [{ clave: { orden: 1 }, opciones: { name: 'orden' } }],
  // Un documento por destino y día. (`likes` usa el _id del capítulo, ya único.)
  estadisticas: [
    { clave: { destino: 1, dia: 1 }, opciones: { name: 'destino_dia_unico', unique: true } },
  ],
  // TTL: Mongo borra solo al vencer.
  sesiones: [
    { clave: { venceEl: 1 }, opciones: { name: 'vence_ttl', expireAfterSeconds: 0 } },
  ],
  limites: [
    { clave: { creado: 1 }, opciones: { name: 'creado_ttl', expireAfterSeconds: 600 } },
  ],
}

/**
 * Crea todos los índices en `db`. Devuelve la lista de los que pidió,
 * como "coleccion.nombre".
 */
export async function crearIndices(db) {
  const hechos = []
  for (const [coleccion, indices] of Object.entries(INDICES)) {
    for (const { clave, opciones } of indices) {
      await db.collection(coleccion).createIndex(clave, opciones)
      hechos.push(`${coleccion}.${opciones.name}`)
    }
  }
  return hechos
}

async function main() {
  const uri = process.env.MONGODB_URI
  if (!uri || !uri.trim()) {
    console.error('Falta la variable de entorno MONGODB_URI. Cargala en la terminal antes de correr el script.')
    process.exit(1)
  }

  let cliente
  try {
    // Dentro del try: un URI mal formado tira MongoParseError al construir el cliente.
    cliente = new MongoClient(uri)
    await cliente.connect()
    const db = cliente.db()
    // Solo el nombre de la base: nunca el URI ni la contraseña.
    console.log(`Creando índices en la base "${db.databaseName}"...`)
    const hechos = await crearIndices(db)
    for (const h of hechos) console.log(`  ok  ${h}`)
    console.log(`Listo: ${hechos.length} índices en la base "${db.databaseName}".`)
  } catch (err) {
    // El mensaje del driver puede incluir el host: se muestra solo el tipo de error.
    console.error(`No se pudieron crear los índices (${err?.name ?? 'error'}).`)
    process.exitCode = 1
  } finally {
    if (cliente) await cliente.close().catch(() => {})
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
