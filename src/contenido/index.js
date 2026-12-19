import { ErrorNoEncontrado, enviar, pedir } from "./api.js";
import { fechaCorta, fechaLarga, mes } from "./fechas.js";

// La capa de contenido: lo único que los componentes conocen. Lee de la API (asíncrona)
// y devuelve los datos con la forma que usan las páginas. Un 404 de la API devuelve null.

const aLF = (texto) => texto.replace(/\r\n?/g, "\n");

async function pedirONull(ruta) {
  try {
    return await pedir(ruta);
  } catch (error) {
    if (error instanceof ErrorNoEncontrado) return null;
    throw error;
  }
}

function aEntregaDeLista(e) {
  const base = { numero: e.numero, titulo: e.titulo ?? null, mesPrevisto: null };
  if (e.estado === "publicado") {
    return {
      ...base,
      estado: "publicada",
      fecha: fechaLarga(e.fecha),
      fechaCorta: fechaCorta(e.fecha),
      rango: e.rango,
      lectura: e.lectura,
    };
  }
  if (e.estado === "programado") {
    return {
      ...base,
      estado: "programada",
      publicarEn: e.publicarEn,
      saleEl: fechaCorta(e.publicarEn),
      mesPrevisto: mes(e.publicarEn),
      rango: e.rango ?? null,
    };
  }
  return { ...base, estado: "proxima", mesPrevisto: e.mesPrevisto ?? null, rango: e.rango ?? null };
}

// GET /api/portada -> { textos, entregas, lugares, destacados }
export async function getPortada() {
  const p = await pedir("/api/portada");
  const t = p.textos;
  return {
    textos: {
      lineaSuperior: t.lineaSuperior,
      frase: t.frase,
      concepto: t.concepto,
      instagramCaja: { titulo: t.cajaTitulo, parrafo: t.cajaParrafo },
      lugaresIntro: t.calleIntro,
      lugaresCierre: t.calleCierre,
      pie: t.pie,
    },
    entregas: p.entregas.map(aEntregaDeLista),
    lugares: p.lugares,
    destacados: p.destacados ?? [],
  };
}

// GET /api/entregas/:n -> la entrega con su índice, o null si no existe o no está publicada.
export async function getEntrega(numero) {
  const e = await pedirONull(`/api/entregas/${encodeURIComponent(numero)}`);
  if (!e) return null;
  return {
    ...e,
    fecha: fechaLarga(e.fecha),
    capitulos: e.capitulos.map((c) => ({ ...c, saleEl: fechaCorta(c.publicarEn) })),
  };
}

// GET /api/entregas/:n/capitulos/:c -> { capitulo, esUltimo, siguiente }, o null si no se puede leer.
export async function getCapitulo(numeroEntrega, numeroCapitulo) {
  const c = await pedirONull(
    `/api/entregas/${encodeURIComponent(numeroEntrega)}/capitulos/${encodeURIComponent(numeroCapitulo)}`,
  );
  if (!c) return null;
  return {
    capitulo: { id: c.id, numero: c.numero, titulo: c.titulo ?? null, texto: aLF(c.texto) },
    esUltimo: Boolean(c.esUltimo),
    siguiente: c.siguiente ? { ...c.siguiente, saleEl: fechaCorta(c.siguiente.publicarEn) } : null,
    comentarios: c.comentarios ?? [],
  };
}

// POST /api/comentarios -> queda pendiente hasta que Abril lo apruebe. `sitio` es el campo trampa.
export async function enviarComentario({ capitulo, nombre, texto, sitio = "" }) {
  await enviar("/api/comentarios", { capitulo, nombre, texto, sitio });
}
