// Lleva a la base lo que hoy vive en el repo (ver docs/backend.md, "Migración"):
//   - entregas y lugares de src/data/entregas.js
//   - textos de la portada de src/data/textos.js
//   - texto de los capítulos de contenido/entrega-1/*.md
//
// Se corre una vez por base: `MONGODB_URI=... node scripts/migrar-a-base.mjs [--forzar]`.
//
// El texto de Abril no se toca: cada .md se guarda tal cual (solo CRLF -> LF), en
// `publicado` y en `borrador`, se vuelve a leer de la base y se compara byte a byte
// con el archivo. Si algo no coincide, falla y deshace lo que escribió esta corrida.
//
// Sin `--forzar` es idempotente: lo que ya existe (por número de entrega, número de
// capítulo o nombre de lugar) no se toca ni se duplica. Con `--forzar` se reemplaza
// lo que ya existe (conserva el `_id`, para que no se rompan las referencias).
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MongoClient, ObjectId } from 'mongodb'
import { argentinaAUtc } from '../netlify/lib/fechas.js'

const RAIZ_POR_DEFECTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

// Estado de src/data/entregas.js -> estado de la base.
const ESTADOS = { publicada: 'publicado', proxima: 'borrador' }

/** Error con un mensaje pensado para mostrarse tal cual (en español). */
export class ErrorMigracion extends Error {
  constructor(mensaje) {
    super(mensaje)
    this.name = 'ErrorMigracion'
  }
}

/** "19 de diciembre de 2026" (fecha de Argentina) -> Date en UTC. */
function fechaLargaAUtc(texto) {
  const m = /^(\d{1,2}) de ([a-záéíóú]+) de (\d{4})$/.exec(texto ?? '')
  const mes = m ? MESES.indexOf(m[2]) + 1 : 0
  const fecha = mes ? argentinaAUtc(Number(m[3]), mes, Number(m[1])) : null
  if (!fecha) throw new ErrorMigracion(`No se entiende la fecha "${texto}" de una entrega.`)
  return fecha
}

/** Lee un .md como UTF-8 estricto y pasa CRLF a LF. Nada más. */
async function leerMarkdown(ruta) {
  let buffer
  try {
    buffer = await readFile(ruta)
  } catch {
    throw new ErrorMigracion(`No se pudo leer el archivo ${ruta}.`)
  }
  let texto
  try {
    texto = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer)
  } catch {
    throw new ErrorMigracion(`El archivo ${ruta} no es UTF-8 válido.`)
  }
  return texto.replace(/\r\n/g, '\n')
}

const igualesAlByte = (a, b) =>
  typeof a === 'string' && typeof b === 'string' && Buffer.from(a, 'utf8').equals(Buffer.from(b, 'utf8'))

async function importarDatos(raiz) {
  const cargar = async (relativa) => {
    try {
      return await import(pathToFileURL(path.join(raiz, relativa)).href)
    } catch {
      throw new ErrorMigracion(`No se pudo cargar ${relativa}.`)
    }
  }
  const { entregas, lugares } = await cargar('src/data/entregas.js')
  const { textos } = await cargar('src/data/textos.js')
  return { entregas, lugares, textos }
}

/** Arma todos los documentos y lee los .md. No toca la base. */
async function prepararDatos(raiz) {
  const { entregas, lugares, textos } = await importarDatos(raiz)
  const ahora = new Date()

  const docsEntregas = []
  const docsCapitulos = []
  for (const e of entregas) {
    const estado = ESTADOS[e.estado]
    if (!estado) throw new ErrorMigracion(`La entrega ${e.numero} tiene un estado desconocido: "${e.estado}".`)
    const fecha = e.fecha ? fechaLargaAUtc(e.fecha) : null
    docsEntregas.push({
      numero: e.numero,
      titulo: e.titulo ?? null,
      estado,
      publicarEn: null,
      fecha,
      mesPrevisto: e.mesPrevisto ?? null,
      rango: e.rango ?? null,
      lectura: e.lectura ?? null,
      cierre: e.cierre ?? [],
      colofon: e.colofon ?? null,
    })
    for (const c of e.capitulos) {
      const texto = await leerMarkdown(path.join(raiz, 'contenido', `entrega-${e.numero}`, c.archivo))
      docsCapitulos.push({ entregaNumero: e.numero, numero: c.numero, estado, titulo: c.titulo ?? null, texto, fecha })
    }
  }

  const docsLugares = lugares.map((l, i) => ({
    lugar: l.lugar,
    detalle: l.detalle ?? null,
    fecha: l.fecha,
    orden: i + 1,
  }))

  const portada = {
    _id: 'portada',
    lineaSuperior: textos.lineaSuperior,
    frase: textos.frase,
    concepto: textos.concepto,
    cajaTitulo: textos.instagramCaja.titulo,
    cajaParrafo: textos.instagramCaja.parrafo,
    calleIntro: textos.lugaresIntro,
    calleCierre: textos.lugaresCierre,
    pie: textos.pieDerechoAutor,
  }
  for (const [clave, valor] of Object.entries(portada)) {
    if (valor === undefined) throw new ErrorMigracion(`Falta el texto "${clave}" de la portada en src/data/textos.js.`)
  }

  const numeros = docsCapitulos.map((c) => c.numero)
  if (new Set(numeros).size !== numeros.length) throw new ErrorMigracion('Hay dos capítulos con el mismo número en src/data/entregas.js.')

  return { docsEntregas, docsCapitulos, docsLugares, portada, ahora }
}

/**
 * Migra a `db`. Devuelve un resumen de lo que hizo. Si algo falla, deshace lo que
 * escribió esta corrida y tira un ErrorMigracion con un mensaje en español.
 *
 * @param {import('mongodb').Db} db
 * @param {{ forzar?: boolean, raiz?: string }} opciones `raiz`: carpeta con `src/data/` y
 *   `contenido/` (por defecto, la del repo); sirve para probar con archivos alternativos.
 */
export async function migrar(db, { forzar = false, raiz = RAIZ_POR_DEFECTO } = {}) {
  // 1. Todo lo que se puede validar sin escribir, antes de escribir.
  const { docsEntregas, docsCapitulos, docsLugares, portada, ahora } = await prepararDatos(raiz)

  const resumen = {
    entregas: { creadas: 0, reemplazadas: 0, existentes: 0 },
    capitulos: { creados: 0, reemplazados: 0, existentes: 0 },
    lugares: { creados: 0, reemplazados: 0, existentes: 0 },
    portada: 'creada',
  }
  const deshacer = [] // funciones que revierten lo escrito, en orden de escritura
  const aVerificar = [] // { numero, texto } de los capítulos escritos en esta corrida

  const colEntregas = db.collection('entregas')
  const colCapitulos = db.collection('capitulos')
  const colLugares = db.collection('lugares')
  const colPortada = db.collection('portada')

  // Escribe `doc` si no existe (o lo reemplaza con --forzar). Devuelve { _id, accion }.
  async function escribir(col, filtro, doc) {
    const previo = await col.findOne(filtro)
    if (previo && !forzar) return { _id: previo._id, accion: 'existente' }
    if (previo) {
      const nuevo = { ...doc, _id: previo._id }
      if (previo.creada !== undefined && 'creada' in doc) nuevo.creada = previo.creada
      if (previo.creado !== undefined && 'creado' in doc) nuevo.creado = previo.creado
      await col.replaceOne({ _id: previo._id }, nuevo)
      deshacer.push(() => col.replaceOne({ _id: previo._id }, previo))
      return { _id: previo._id, accion: 'reemplazado' }
    }
    const _id = doc._id ?? new ObjectId()
    await col.insertOne({ ...doc, _id })
    deshacer.push(() => col.deleteOne({ _id }))
    return { _id, accion: 'creado' }
  }

  // Suma una acción al grupo del resumen (los grupos usan creadas/creados según el género).
  const contar = (grupo, accion) => {
    const [creado, reemplazado] = 'creadas' in grupo ? ['creadas', 'reemplazadas'] : ['creados', 'reemplazados']
    grupo[{ creado, reemplazado, existente: 'existentes' }[accion]]++
  }

  try {
    // 2. Entregas.
    const idEntrega = new Map()
    for (const e of docsEntregas) {
      const r = await escribir(colEntregas, { numero: e.numero }, { ...e, creada: ahora, actualizada: ahora })
      idEntrega.set(e.numero, r._id)
      contar(resumen.entregas, r.accion)
    }

    // 3. Capítulos: el mismo texto en `publicado` y en `borrador`.
    for (const c of docsCapitulos) {
      const titulo = c.titulo
      const doc = {
        entrega: idEntrega.get(c.entregaNumero),
        numero: c.numero,
        estado: c.estado,
        publicarEn: null,
        publicado: { titulo, texto: c.texto, fecha: c.fecha },
        borrador: { titulo, texto: c.texto, actualizado: ahora },
        cambiosEn: null,
        creado: ahora,
        actualizado: ahora,
      }
      const r = await escribir(colCapitulos, { numero: c.numero }, doc)
      contar(resumen.capitulos, r.accion)
      if (r.accion !== 'existente') aVerificar.push({ numero: c.numero, texto: c.texto })
    }

    // 4. Lugares (se identifican por su nombre) y portada.
    for (const l of docsLugares) {
      const r = await escribir(colLugares, { lugar: l.lugar }, l)
      contar(resumen.lugares, r.accion)
    }
    const rp = await escribir(colPortada, { _id: 'portada' }, { ...portada, actualizada: ahora })
    resumen.portada = rp.accion === 'existente' ? 'existente' : rp.accion === 'reemplazado' ? 'reemplazada' : 'creada'

    // 5. Verificación: se vuelve a leer todo de la base y se compara con el origen.
    for (const { numero, texto } of aVerificar) {
      const guardado = await colCapitulos.findOne({ numero })
      for (const parte of ['publicado', 'borrador']) {
        if (!igualesAlByte(guardado?.[parte]?.texto, texto)) {
          throw new ErrorMigracion(
            `El texto del capítulo ${numero} (${parte}) no quedó idéntico al archivo. No se guardó nada de esta corrida.`,
          )
        }
      }
    }
    if (rp.accion !== 'existente') {
      const guardada = await colPortada.findOne({ _id: 'portada' })
      for (const [clave, valor] of Object.entries(portada)) {
        if (JSON.stringify(guardada?.[clave]) !== JSON.stringify(valor)) {
          throw new ErrorMigracion(
            `El texto "${clave}" de la portada no quedó idéntico a src/data/textos.js. No se guardó nada de esta corrida.`,
          )
        }
      }
    }
  } catch (err) {
    let sinDeshacer = false
    for (const f of deshacer.reverse()) {
      try {
        await f()
      } catch {
        sinDeshacer = true
      }
    }
    if (sinDeshacer) {
      throw new ErrorMigracion(
        'La migración falló y no se pudo deshacer todo lo que escribió. Revisá la base antes de volver a correrla.',
      )
    }
    if (err instanceof ErrorMigracion) throw err
    throw new ErrorMigracion(`La migración falló (${err?.name ?? 'error'}). No se guardó nada de esta corrida.`)
  }

  return resumen
}

async function main() {
  const args = process.argv.slice(2)
  const desconocidos = args.filter((a) => a !== '--forzar')
  if (desconocidos.length) {
    console.error(`Opción desconocida: ${desconocidos.join(' ')}. La única opción es --forzar.`)
    process.exit(1)
  }
  const forzar = args.includes('--forzar')

  const uri = process.env.MONGODB_URI
  if (!uri || !uri.trim()) {
    console.error('Falta la variable de entorno MONGODB_URI. Cargala en la terminal antes de correr el script.')
    process.exit(1)
  }

  let cliente
  try {
    cliente = new MongoClient(uri)
    await cliente.connect()
    const db = cliente.db()
    // Solo el nombre de la base: nunca el URI ni la contraseña.
    console.log(`Migrando a la base "${db.databaseName}"${forzar ? ' (con --forzar)' : ''}...`)
    const r = await migrar(db, { forzar })
    console.log(`  entregas:  ${r.entregas.creadas} creadas, ${r.entregas.reemplazadas} reemplazadas, ${r.entregas.existentes} ya estaban`)
    console.log(`  capítulos: ${r.capitulos.creados} creados, ${r.capitulos.reemplazados} reemplazados, ${r.capitulos.existentes} ya estaban`)
    console.log(`  lugares:   ${r.lugares.creados} creados, ${r.lugares.reemplazados} reemplazados, ${r.lugares.existentes} ya estaban`)
    console.log(`  portada:   ${r.portada}`)
    console.log(`Listo: los textos de los capítulos nuevos quedaron idénticos a los archivos.`)
  } catch (err) {
    // El mensaje del driver puede incluir el host: solo se muestran los mensajes propios.
    if (err instanceof ErrorMigracion) console.error(err.message)
    else console.error(`No se pudo migrar (${err?.name ?? 'error'}).`)
    process.exitCode = 1
  } finally {
    if (cliente) await cliente.close().catch(() => {})
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
