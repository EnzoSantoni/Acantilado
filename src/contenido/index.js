import { entregas, lugares } from "../data/entregas.js";

// Vite 8: query '?raw' + import 'default' devuelve el texto de cada archivo.
const archivos = import.meta.glob("/contenido/entrega-*/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

const aLF = (texto) => texto.replace(/\r\n?/g, "\n");

export function getEntregas() {
  return entregas;
}

export function getEntrega(numero) {
  const entrega = entregas.find((e) => e.numero === Number(numero));
  if (!entrega || entrega.estado !== "publicada") return null;

  const capitulos = entrega.capitulos.map(({ numero: n, titulo, archivo }) => {
    const ruta = `/contenido/entrega-${entrega.numero}/${archivo}`;
    if (!(ruta in archivos)) {
      throw new Error(`Falta el archivo ${ruta} de la entrega ${entrega.numero}.`);
    }
    return { numero: n, titulo, texto: aLF(archivos[ruta]) };
  });

  return { ...entrega, capitulos };
}

// Devuelve { entrega, capitulo, siguiente } o null si la entrega o el capítulo no existen.
export function getCapitulo(numeroEntrega, numeroCapitulo) {
  const entrega = getEntrega(numeroEntrega);
  if (!entrega) return null;
  const i = entrega.capitulos.findIndex(
    (c) => String(c.numero) === String(numeroCapitulo),
  );
  if (i === -1) return null;
  return {
    entrega,
    capitulo: entrega.capitulos[i],
    siguiente: entrega.capitulos[i + 1] ?? null,
  };
}

export function getLugares() {
  return lugares;
}
