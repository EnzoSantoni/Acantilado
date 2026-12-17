// AVISO: este script ya no es la fuente del texto de la novela: ver scripts/extraer-maqueta.mjs.
// Pisaría los .md con el texto provisorio del sitio viejo, así que no hace nada
// si no se lo corre con --sitio-viejo.
//
// Migra los capítulos 1 a 3 del sitio viejo (src/legacy/data/chapters.js)
// a contenido/entrega-1/capitulo-N.md, sin reescribir el texto.
// Única transformación: si un `***` (separador de escena) no tiene una línea
// en blanco después, se la agrega (lo exige docs/contenido.md). Todo lo demás
// queda byte a byte igual. Después de escribir, el script relee los archivos y
// los compara con el original; si algo difiere, termina con error.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

if (!process.argv.includes("--sitio-viejo")) {
  console.error("Este script ya no es la fuente del texto de la novela: ver scripts/extraer-maqueta.mjs.");
  console.error("No se escribió nada. Para migrar el sitio viejo de todas formas: node scripts/migrar-capitulos.mjs --sitio-viejo");
  process.exit(1);
}

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const origen = join(raiz, "src/legacy/data/chapters.js");
const salida = join(raiz, "contenido/entrega-1");
const CAPITULOS = [1, 2, 3];

// chapters.js importa .jpeg: se lee como texto y se extrae `parrafos`.
const fuente = readFileSync(origen, "utf8");
const marcas = [...fuente.matchAll(/numero:\s*(\d+)[\s\S]*?parrafos:\s*`/g)];

function extraer(n) {
  const m = marcas.find((x) => Number(x[1]) === n);
  if (!m) throw new Error(`No encontré el capítulo ${n} en chapters.js`);
  const ini = m.index + m[0].length;
  const fin = fuente.indexOf("`", ini);
  const crudo = fuente.slice(ini, fin);
  // Un template literal de JS no interpreta nada de esto si no hay "\" ni "${".
  if (crudo.includes("\\") || crudo.includes("${")) {
    throw new Error(`Capítulo ${n}: tiene "\\" o "\${"; el script no lo interpreta`);
  }
  // JS normaliza CRLF a LF dentro de un template literal: se hace lo mismo.
  return crudo.replace(/\r\n?/g, "\n");
}

const SEP_SIN_BLANCO = /^\*\*\*\n(?!\n)/gm; // `***` seguido de texto, sin línea en blanco

let fallas = 0;
mkdirSync(salida, { recursive: true });
for (const n of CAPITULOS) {
  const original = extraer(n).trim();
  const escrito = original.replace(SEP_SIN_BLANCO, "***\n\n");
  const insertadas = (original.match(SEP_SIN_BLANCO) || []).length;
  const archivo = join(salida, `capitulo-${n}.md`);
  writeFileSync(archivo, escrito + "\n", "utf8");

  // Verificación: se relee el archivo, y línea por línea contra el original (ignorando espacios al
  // principio y al final): la única diferencia admitida es una línea en blanco
  // agregada justo después de un `***` que no la tenía.
  const releido = readFileSync(archivo, "utf8").replace(/\r\n?/g, "\n").trim();
  const reconstruido = releido.split("\n");
  // Reconstrucción: recorre original y releído línea por línea.
  const lo = original.split("\n");
  const lr = reconstruido;
  let i = 0, j = 0, extra = 0, ok = true;
  while (i < lo.length && j < lr.length) {
    if (lo[i] === lr[j]) { i++; j++; continue; }
    // única diferencia permitida: una línea vacía agregada justo después de `***`
    if (lr[j] === "" && j > 0 && lr[j - 1] === "***" && lo[i - 1] === "***" && lo[i] !== "") { j++; extra++; continue; }
    ok = false; break;
  }
  ok = ok && i === lo.length && j === lr.length && extra === insertadas;
  const idem = original === releido;
  console.log(
    `capitulo-${n}.md: ${ok ? "IDÉNTICO" : "DISTINTO"} al original` +
      ` (${original.length} caracteres, ${insertadas} línea(s) en blanco agregada(s) tras ***` +
      `${idem ? "" : ", fuera de eso idéntico"})`
  );
  if (!ok) fallas++;
}
if (fallas) {
  console.error(`\n${fallas} capítulo(s) no coinciden con el original.`);
  process.exit(1);
}
console.log("\nTodos los capítulos coinciden con el original.");
