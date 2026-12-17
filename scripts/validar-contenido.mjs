// Valida el contenido antes de cada build ("prebuild" en package.json).
// Uso:
//   node scripts/validar-contenido.mjs [ruta/al/entregas.js]
// o con la variable de entorno VALIDAR_ENTREGAS=ruta/al/entregas.js
// Sin argumento usa src/data/entregas.js. Los .md se buscan siempre en contenido/.
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pedido = process.argv[2] || process.env.VALIDAR_ENTREGAS;
const rutaDatos = pedido ? path.resolve(pedido) : path.join(raiz, "src", "data", "entregas.js");
const ESTADOS = ["publicada", "proxima", "sin-escribir"];

const errores = [];
const error = (mensaje) => errores.push(mensaje);

function terminar() {
  console.error("\nNo se puede armar el sitio: el contenido tiene problemas.\n");
  for (const e of errores) console.error(`  - ${e}`);
  console.error("\nCorregilos y volvé a correr el build.");
  process.exit(1);
}

if (!existsSync(rutaDatos)) {
  error(`No existe el archivo de datos de las entregas: ${rutaDatos}`);
  terminar();
}

let entregas;
try {
  ({ entregas } = await import(pathToFileURL(rutaDatos).href));
} catch (e) {
  error(`No se pudo leer el archivo de datos ${rutaDatos}: ${e.message}`);
  terminar();
}

if (!Array.isArray(entregas)) {
  error("El archivo de datos tiene que exportar un array llamado `entregas`.");
  terminar();
}

const vistas = new Set();
for (const entrega of entregas) {
  const n = entrega?.numero;
  if (!Number.isInteger(n) || n < 1) {
    error(`Hay una entrega con un número inválido (${JSON.stringify(n)}): tiene que ser un entero desde 1.`);
    continue;
  }
  if (vistas.has(n)) error(`El número de entrega ${n} está repetido.`);
  vistas.add(n);

  if (!ESTADOS.includes(entrega.estado)) {
    error(`Entrega ${n}: estado inválido (${JSON.stringify(entrega.estado)}). Tiene que ser: ${ESTADOS.join(", ")}.`);
  }

  const capitulos = entrega.capitulos;
  if (!Array.isArray(capitulos)) {
    error(`Entrega ${n}: \`capitulos\` tiene que ser una lista.`);
    continue;
  }
  if (entrega.estado === "publicada" && capitulos.length === 0) {
    error(`Entrega ${n}: está publicada pero no tiene capítulos.`);
  }

  const numerosCap = new Set();
  const archivos = new Set();
  for (const cap of capitulos) {
    if (!Number.isInteger(cap?.numero)) {
      error(`Entrega ${n}: hay un capítulo sin número válido.`);
    } else if (numerosCap.has(cap.numero)) {
      error(`Entrega ${n}: el capítulo ${cap.numero} está repetido.`);
    } else numerosCap.add(cap.numero);

    if (typeof cap?.archivo !== "string" || !cap.archivo.endsWith(".md")) {
      error(`Entrega ${n}, capítulo ${cap?.numero}: \`archivo\` tiene que ser un nombre terminado en .md.`);
      continue;
    }
    if (archivos.has(cap.archivo)) {
      error(`Entrega ${n}: el archivo ${cap.archivo} figura en más de un capítulo.`);
    }
    archivos.add(cap.archivo);

    const rel = `contenido/entrega-${n}/${cap.archivo}`;
    const abs = path.join(raiz, rel);
    if (!existsSync(abs) || !statSync(abs).isFile()) {
      error(`Falta el archivo ${rel} (entrega ${n}, capítulo ${cap.numero}).`);
    } else if (readFileSync(abs, "utf8").trim() === "") {
      error(`El archivo ${rel} está vacío (entrega ${n}, capítulo ${cap.numero}).`);
    }
  }
}

if (errores.length) terminar();

console.log(`Contenido OK: ${entregas.length} entregas revisadas (${path.relative(raiz, rutaDatos) || rutaDatos}).`);
