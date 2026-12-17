// Extrae el texto de los capítulos 1 a 3 de la maqueta de Abril
// (docs/boceto/Lectura.dc.html y docs/boceto/Final.dc.html) a
// contenido/entrega-1/capitulo-N.md, sin retipear nada.
//
// Reglas (docs/contenido.md):
// - Dentro de cada <section id="capN">, el texto es el de los <p> del bloque de prosa
//   (el <div> con font-size: 20px). El número y el título del capítulo quedan afuera.
// - Cada <p> es un párrafo (línea en blanco entre uno y otro).
// - Un <p> que solo tiene el ornamento (&#10039;) es un separador de escena: ***.
// - Las entidades HTML se decodifican. <em>/<i> -> *...*, <strong>/<b> -> **...**.
//   Cualquier otra etiqueta dentro de un <p> (por ejemplo <br>) hace fallar el script.
// - Una línea que empiece con "- ", "+ ", "# ", "> " o "N. " se escapa con "\".
// Después de escribir, el script relee los .md y los compara con la maqueta
// (mismas palabras, mismo orden, misma cantidad de párrafos y de separadores).
// Si algo no coincide, termina con error.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const boceto = join(raiz, "docs/boceto");
const salida = join(raiz, "contenido/entrega-1");

const FUENTES = [
  { n: 1, archivo: "Lectura.dc.html", id: "cap1" },
  { n: 2, archivo: "Final.dc.html", id: "cap2" },
  { n: 3, archivo: "Final.dc.html", id: "cap3" },
];

const NOMBRADAS = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  mdash: "—", ndash: "–", laquo: "«", raquo: "»", hellip: "…",
  larr: "←", rarr: "→", iexcl: "¡", iquest: "¿",
};

function decodificar(s) {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, e) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return String.fromCodePoint(cp);
    }
    if (!(e in NOMBRADAS)) throw new Error(`Entidad desconocida: ${m}`);
    return NOMBRADAS[e];
  });
}

const ORNAMENTO = String.fromCodePoint(10039); // &#10039; (el ornamento de la maqueta)

// Devuelve [{ tipo: "p" | "sep", texto }] de la sección.
function extraer({ n, archivo, id }) {
  const html = readFileSync(join(boceto, archivo), "utf8").replace(/\r\n?/g, "\n");
  const ini = html.indexOf(`<section id="${id}"`);
  if (ini < 0) throw new Error(`Capítulo ${n}: no encuentro <section id="${id}"> en ${archivo}`);
  const fin = html.indexOf("</section>", ini);
  const seccion = html.slice(ini, fin);
  // El bloque de prosa: el <div> de 20px de la sección.
  const d = seccion.search(/<div[^>]*font-size:\s*20px[^>]*>/);
  if (d < 0) throw new Error(`Capítulo ${n}: no encuentro el bloque de prosa`);
  const cuerpo = seccion.slice(d);
  const cierre = cuerpo.indexOf("</div>");
  if (cierre < 0) throw new Error(`Capítulo ${n}: bloque de prosa sin cerrar`);
  const prosa = cuerpo.slice(cuerpo.indexOf(">") + 1, cierre);

  // Todo lo que hay entre los <p> tiene que ser solo espacio en blanco.
  const resto = prosa.replace(/<p\b[^>]*>[\s\S]*?<\/p>/g, "");
  if (resto.trim() !== "") throw new Error(`Capítulo ${n}: hay algo que no es <p> en la prosa: ${resto.trim().slice(0, 80)}`);

  const items = [];
  for (const m of prosa.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
    let interior = m[1];
    interior = interior.replace(/<(em|i)>/g, "*").replace(/<\/(em|i)>/g, "*");
    interior = interior.replace(/<(strong|b)>/g, "**").replace(/<\/(strong|b)>/g, "**");
    if (/<[^>]+>/.test(interior)) throw new Error(`Capítulo ${n}: etiqueta no prevista en un <p>: ${interior.slice(0, 80)}`);
    const texto = decodificar(interior);
    if (texto.trim() === ORNAMENTO) items.push({ tipo: "sep" });
    else {
      if (texto.includes(ORNAMENTO)) throw new Error(`Capítulo ${n}: ornamento mezclado con texto`);
      if (/[*_\\`]/.test(texto.replace(/\*\*?(?=\S)|(?<=\S)\*\*?/g, ""))) {
        throw new Error(`Capítulo ${n}: el texto tiene *, _, \\ o \` que Markdown interpretaría: ${texto.slice(0, 80)}`);
      }
      items.push({ tipo: "p", texto });
    }
  }
  if (items.length === 0) throw new Error(`Capítulo ${n}: sin párrafos`);
  return items;
}

const escapes = [];
function escapar(n, i, texto) {
  const m = texto.match(/^(\d+)\. /);
  if (m) {
    escapes.push(`capitulo-${n}.md, párrafo ${i}: "${texto.slice(0, 30)}"`);
    return texto.replace(/^(\d+)\./, "$1\\.");
  }
  if (/^([-+#>]) /.test(texto) || /^#{1,6}\s/.test(texto) || /^>/.test(texto) || /^[-+]\s/.test(texto)) {
    escapes.push(`capitulo-${n}.md, párrafo ${i}: "${texto.slice(0, 30)}"`);
    return "\\" + texto;
  }
  return texto;
}

const palabras = (s) => s.split(/\s+/).filter(Boolean);

mkdirSync(salida, { recursive: true });
let fallas = 0;
let totalPalabras = 0;
for (const f of FUENTES) {
  const items = extraer(f);
  const bloques = items.map((it, i) => (it.tipo === "sep" ? "***" : escapar(f.n, i + 1, it.texto)));
  const archivo = join(salida, `capitulo-${f.n}.md`);
  writeFileSync(archivo, bloques.join("\n\n") + "\n", "utf8");

  // Verificación: se relee el .md y se lo compara con la maqueta.
  const releido = readFileSync(archivo, "utf8").replace(/\r\n?/g, "\n");
  const rb = releido.replace(/\n+$/, "").split(/\n{2,}/);
  const rp = rb.filter((b) => b !== "***");
  const rs = rb.filter((b) => b === "***").length;
  const ep = items.filter((i) => i.tipo === "p");
  const es = items.length - ep.length;
  const sinEscape = (b) => b.replace(/^\\(?=[-+#>])/, "").replace(/^(\d+)\\\./, "$1.");
  const mismoOrden = rb.length === items.length &&
    rb.every((b, i) => (items[i].tipo === "sep" ? b === "***" : b.includes("\n") === false && sinEscape(b) === items[i].texto));
  const mismasPalabras = palabras(rp.map(sinEscape).join(" ")).join(" ") === palabras(ep.map((p) => p.texto).join(" ")).join(" ");
  const ok = mismoOrden && mismasPalabras && rp.length === ep.length && rs === es;
  const nPal = palabras(ep.map((p) => p.texto).join(" ")).length;
  totalPalabras += nPal;
  console.log(
    `capitulo-${f.n}.md: ${ok ? "IDÉNTICO" : "DISTINTO"} a la maqueta (${f.archivo}#${f.id}): ` +
      `${rp.length} párrafos, ${rs} separadores, ${nPal} palabras`
  );
  if (!ok) fallas++;
}
console.log(`\nPalabras en total: ${totalPalabras} (~${(totalPalabras / 230).toFixed(1)} min a 230 palabras por minuto)`);
console.log(escapes.length ? `Líneas escapadas:\n  ${escapes.join("\n  ")}` : "Líneas escapadas para Markdown: ninguna");
if (fallas) {
  console.error(`\n${fallas} capítulo(s) no coinciden con la maqueta.`);
  process.exit(1);
}
console.log("\nTodos los capítulos coinciden con la maqueta.");
