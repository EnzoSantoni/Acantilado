// Paso 2.10, parte 1: la guía de Abril nombra cada pantalla y cada botón como en el panel.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { textos } from "../src/panel/textos.js";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const guia = leer("../docs/guia-abril.md");
const leeme = leer("../contenido/LEEME.md");

const sinComillas = (s) => s.replace(/[“”"]/g, "").replace(/\s+/g, " ").trim();

// Todas las cadenas del panel; las funciones se prueban con valores de ejemplo.
function recolectar(valor, salida) {
  if (typeof valor === "string") salida.push(valor);
  else if (typeof valor === "function") {
    for (const args of [[1, 2], ["20:14"], ["lunes"], ["x"]]) {
      try {
        const r = valor(...args);
        if (typeof r === "string") salida.push(r);
      } catch {
        /* se ignora */
      }
    }
  } else if (Array.isArray(valor)) valor.forEach((v) => recolectar(v, salida));
  else if (valor && typeof valor === "object") Object.values(valor).forEach((v) => recolectar(v, salida));
  return salida;
}
const delPanel = recolectar(textos, []).map(sinComillas);
const existe = (s) => {
  const n = sinComillas(s);
  return delPanel.some((p) => p === n || p.startsWith(n) || p.includes(n));
};

// Negritas que no son nombres del panel.
const NO_ES_DEL_PANEL = ["Enter", "Ningún comentario se ve hasta que lo aprobás."];

describe("guía de Abril: nombres del panel", () => {
  const negritas = [...guia.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1].replace(/[:.]$/, (c) => c));

  it("tiene negritas para revisar", () => {
    expect(negritas.length).toBeGreaterThan(50);
  });

  it("cada nombre en negrita existe tal cual en el panel", () => {
    const faltan = negritas.filter((b) => {
      if (NO_ES_DEL_PANEL.includes(b)) return false;
      const sinPunto = b.replace(/[.:]$/, "");
      if (b.startsWith("Guardado a las")) return !existe("Guardado a las ");
      return !existe(b) && !existe(sinPunto);
    });
    expect(faltan).toEqual([]);
  });

  it("los mensajes citados entre comillas existen tal cual", () => {
    const citas = [...guia.matchAll(/[“"]([^”"\n]{12,})[”"]/g)].map((m) => m[1]);
    const mensajes = citas.filter((c) => /^(Listo:|Estás editando|Guardado\.|El capítulo va|Guardado a las)/.test(c));
    expect(mensajes.length).toBeGreaterThan(5);
    const faltan = mensajes.filter((c) => !existe(c.replace(/…$/, "")));
    expect(faltan).toEqual([]);
  });

  it("los botones principales del panel aparecen en la guía", () => {
    const botones = [
      textos.entregas.crear,
      textos.entregas.crearBoton,
      textos.entrega.crearCapitulo,
      textos.entrega.guardar,
      textos.entrega.usarSugerencia,
      textos.entrega.subir,
      textos.entrega.bajar,
      textos.entrega.borrar,
      textos.editor.cursiva,
      textos.editor.separador,
      textos.editor.borrar,
      textos.editor.publicarCambios,
      textos.editor.cambiarEstado,
      textos.editor.verHistorial,
      textos.editor.ocultarHistorial,
      textos.editor.verVersion,
      textos.editor.ocultarVersion,
      textos.editor.volverVersion,
      textos.editor.verVistaPrevia,
      textos.editor.ocultarVistaPrevia,
      textos.comentarios.aprobar,
      textos.comentarios.rechazar,
      textos.comentarios.destacar,
      textos.comentarios.quitarDestacado,
      textos.portada.guardar,
      textos.portada.agregar,
      textos.portada.editar,
      textos.portada.guardarLugar,
      textos.portada.cancelar,
      textos.portada.borrar,
      textos.cuenta.boton,
      textos.entrar.boton,
      textos.menu.abrir,
      textos.menu.cerrar,
      textos.menu.salir,
    ];
    const g = sinComillas(guia);
    const faltan = botones.filter((b) => !g.includes(sinComillas(b)));
    expect(faltan).toEqual([]);
  });

  it("las pantallas, pestañas y estados aparecen en la guía", () => {
    const nombres = [
      textos.menu.entregas,
      textos.menu.comentarios,
      textos.menu.estadisticas,
      textos.menu.portada,
      textos.menu.cuenta,
      textos.entrar.titulo,
      textos.cuenta.cambiar,
      textos.entrega.datos,
      textos.entrega.capitulos,
      textos.comentarios.pendiente,
      textos.comentarios.aprobado,
      textos.comentarios.rechazado,
      ...Object.values(textos.estados),
      textos.estadisticas.resumen,
      textos.estadisticas.porCapitulo,
      textos.estadisticas.avance,
      textos.estadisticas.ayudaTitulo,
      textos.portada.textos,
      textos.portada.lugares,
      textos.editor.historial,
      ...Object.values(textos.editor.motivos),
    ];
    const g = sinComillas(guia);
    const faltan = nombres.filter((n) => !g.includes(sinComillas(n)));
    expect(faltan).toEqual([]);
  });
});

describe("guía de Abril: secciones y lenguaje", () => {
  it("tiene las secciones del plan", () => {
    const titulos = [...guia.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].toLowerCase());
    const hay = (re) => titulos.some((t) => re.test(t));
    expect(hay(/entrar/)).toBe(true);
    expect(hay(/crear.*entrega.*cap[ií]tulo/)).toBe(true);
    expect(hay(/escribir/)).toBe(true);
    expect(hay(/programar.*publicar/)).toBe(true);
    expect(hay(/cambiar.*publicado/)).toBe(true);
    expect(hay(/volver a una versi/)).toBe(true);
    expect(hay(/comentarios/)).toBe(true);
    expect(hay(/estad[ií]sticas/)).toBe(true);
    expect(hay(/portada y lugares/)).toBe(true);
    expect(hay(/si algo no anda/)).toBe(true);
  });

  it("menciona cursiva, separador, destacar y moderar", () => {
    expect(guia).toMatch(/Cursiva/);
    expect(guia).toMatch(/Separador de escena/);
    expect(guia).toMatch(/Destacar/);
    expect(guia).toMatch(/Ningún comentario se ve hasta que lo aprobás/);
  });

  it("no usa jerga ni la palabra sorteo", () => {
    for (const palabra of ["API", "endpoint", "JSON", "deploy", "Markdown", "MongoDB", "sorteo"]) {
      const re = new RegExp(`\\b${palabra}\\b`, "i");
      expect(guia, palabra).not.toMatch(re);
    }
  });
});

describe("contenido/LEEME.md", () => {
  it("enlaza a la guía de Abril", () => {
    expect(leeme).toMatch(/\]\(\.\.\/docs\/guia-abril\.md\)/);
  });
});

describe("cursiva en la introducción de \"Dónde salió a la calle\"", () => {
  it("el componente Lugares interpreta la intro como Markdown (la guía promete cursiva)", () => {
    const lugares = leer("../src/components/Lugares.jsx");
    expect(lugares).toMatch(/<Markdown[^>]*>\{intro\}<\/Markdown>/);
    expect(guia).toMatch(/`\*Acantilado\*`/);
  });
});
