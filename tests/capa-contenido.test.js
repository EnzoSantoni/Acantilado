import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { getEntregas, getEntrega } from "../src/contenido/index.js";
import { entregas, lugares } from "../src/data/entregas.js";
import { textos } from "../src/data/textos.js";

describe("capa de contenido", () => {
  it("getEntregas devuelve I, II y III en orden con sus estados", () => {
    const e = getEntregas();
    expect(e.map((x) => x.numero)).toEqual([1, 2, 3]);
    expect(e.map((x) => x.estado)).toEqual(["publicada", "proxima", "proxima"]);
  });
  it("getEntrega(1) trae los 3 capítulos con texto en LF", () => {
    const e = getEntrega(1);
    expect(e.capitulos).toHaveLength(3);
    expect(e.capitulos.map((c) => c.numero)).toEqual([1, 2, 3]);
    for (const c of e.capitulos) {
      expect(c.texto.length).toBeGreaterThan(0);
      expect(c.texto).not.toContain("\r");
    }
  });
  it("getEntrega devuelve null si no existe o no está publicada", () => {
    expect(getEntrega(2)).toBeNull();
    expect(getEntrega(3)).toBeNull();
    expect(getEntrega(99)).toBeNull();
  });
});

describe("metadatos según docs/contenido.md", () => {
  it("Entrega I", () => {
    const e = entregas[0];
    expect(e).toMatchObject({
      numero: 1,
      titulo: "La luz en el acantilado",
      estado: "publicada",
      fecha: "19 de diciembre de 2026",
      fechaCorta: "19 de diciembre",
      mesPrevisto: null,
      rango: "Capítulos 1 a 3",
      lectura: "10 minutos de lectura",
    });
    expect(e.capitulos).toEqual([
      { numero: 1, titulo: null, archivo: "capitulo-1.md" },
      { numero: 2, titulo: "La luz puede susurrarte historias", archivo: "capitulo-2.md" },
      { numero: 3, titulo: null, archivo: "capitulo-3.md" },
    ]);
    expect(e.cierre).toEqual([
      "Hasta acá llega lo que está escrito. La segunda entrega sale en febrero, en esta misma página.",
      "Aviso cuando esté, y mientras tanto voy contando cómo avanza lo que falta.",
    ]);
    expect(e.colofon).toBe(
      "Para anunciar esta entrega se imprimieron doscientas hojas numeradas, cada una con un fragmento, repartidas en mano en la Noche de las Librerías, avenida Corrientes, el 19 de diciembre de 2026.",
    );
  });
  it("Entregas II y III", () => {
    expect(entregas[1]).toMatchObject({
      numero: 2, titulo: null, estado: "proxima", mesPrevisto: "Febrero", rango: "Capítulos 4 a 6",
    });
    expect(entregas[2]).toMatchObject({
      numero: 3, titulo: null, estado: "proxima", mesPrevisto: "Marzo", rango: "Capítulos 7 a 9",
    });
    expect(entregas[1].capitulos).toEqual([]);
    expect(entregas[2].capitulos).toEqual([]);
  });
  it("lugares", () => {
    expect(lugares).toEqual([
      { lugar: "Palermo y Belgrano", detalle: "Códigos QR pegados en la calle", fecha: "Nov 2026" },
      {
        lugar: "Noche de las Librerías, avenida Corrientes",
        detalle: "Entrega I · hojas numeradas 1 a 200",
        fecha: "19 dic 2026",
      },
      { lugar: "Encuentros de lectura, CABA", detalle: null, fecha: "Próximamente" },
    ]);
  });
});

describe("textos fijos según docs/contenido.md", () => {
  it("coinciden exactos", () => {
    expect(textos.autora).toBe("Abril Novoa");
    expect(textos.instagramUrl).toBe("https://www.instagram.com/abby.escritora_acantilado/");
    expect(textos.instagramBoton).toBe("@abby.escritora_acantilado en Instagram");
    expect(textos.pieDerechoAutor).toBe("Registrada en la Dirección Nacional del Derecho de Autor.");
    expect(textos.concepto).toEqual([
      "En el siglo XIX las novelas no salían terminadas. Salían por entregas, un cuaderno por vez, y se leían mientras el autor todavía las estaba escribiendo. Así se publicaron casi todas las que hoy están en los estantes.",
      "*Acantilado* sale igual. Acá abajo está la primera entrega, completa. Las siguientes aparecen en esta misma página, y aviso por Instagram cuando hay una nueva.",
    ]);
    expect(textos.instagramCaja).toEqual({
      titulo: "Cómo enterarte de la próxima",
      parrafo:
        "Aviso cada entrega nueva por Instagram, y ahí voy contando cómo avanza lo que falta escribir.",
    });
    expect(textos.lugaresCierre).toBe(
      "Si tenés una de esas hojas numeradas en la mano, tu ejemplar salió de alguna de estas noches.",
    );
  });
  it("no incluye la frase que Abril sacó", () => {
    expect(JSON.stringify(textos)).not.toContain("No está terminada");
  });
});

function archivos(dir, salida = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) {
      if (n === "legacy") continue;
      archivos(p, salida);
    } else salida.push(p);
  }
  return salida;
}

describe("palabra prohibida", () => {
  it("'sorteo' no aparece en src/ (fuera de legacy) ni en contenido/", () => {
    const raiz = join(import.meta.dirname, "..");
    const lista = [...archivos(join(raiz, "src")), ...archivos(join(raiz, "contenido"))];
    const malos = lista.filter((f) => /sorteo/i.test(readFileSync(f, "utf8")));
    expect(malos.map((f) => relative(raiz, f))).toEqual([]);
  });
});
