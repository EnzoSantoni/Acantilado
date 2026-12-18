// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, readFileSync, existsSync } from "node:fs";
import process from "node:process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const raiz = resolve(import.meta.dirname, "..");
const script = join(raiz, "scripts", "validar-contenido.mjs");
let tmp;

const correr = (args = [], env = {}) =>
  spawnSync(process.execPath, [script, ...args], {
    cwd: raiz,
    encoding: "utf8",
    env: { ...process.env, VALIDAR_ENTREGAS: "", ...env },
  });

const datos = (entregas) => {
  const f = join(tmp, `datos-${Math.random().toString(36).slice(2)}.mjs`);
  writeFileSync(f, `export const entregas = ${JSON.stringify(entregas)};`);
  return f;
};

const cap = (n, archivo) => ({ numero: n, titulo: null, archivo });
const entrega1 = (capitulos) => ({ numero: 1, estado: "publicada", capitulos });

beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), "acantilado-validar-"));
});
afterAll(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe("validación de contenido (script manual)", () => {
  it("con los datos reales sale 0", () => {
    const r = correr();
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("Contenido OK");
  });

  it("acepta datos alternativos válidos por argumento y por variable de entorno", () => {
    const f = datos([entrega1([cap(1, "capitulo-1.md"), cap(2, "capitulo-2.md")])]);
    expect(correr([f]).status).toBe(0);
    expect(correr([], { VALIDAR_ENTREGAS: f }).status).toBe(0);
  });

  it("si falta un .md falla y el mensaje nombra el archivo", () => {
    const f = datos([entrega1([cap(1, "capitulo-1.md"), cap(2, "no-existe-xyz.md")])]);
    const r = correr([f]);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("Falta el archivo");
    expect(r.stderr).toContain("no-existe-xyz.md");
  });

  it("si falta un .md (por variable de entorno) también falla", () => {
    const f = datos([entrega1([cap(1, "otro-faltante.md")])]);
    const r = correr([], { VALIDAR_ENTREGAS: f });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("otro-faltante.md");
  });

  it("si el número de entrega está repetido falla con mensaje claro", () => {
    const f = datos([
      entrega1([cap(1, "capitulo-1.md")]),
      entrega1([cap(1, "capitulo-1.md")]),
    ]);
    const r = correr([f]);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/número de entrega 1 está repetido/);
  });

  it("si el archivo de datos no existe falla con mensaje claro", () => {
    const r = correr([join(tmp, "nada.mjs")]);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("No existe el archivo de datos");
  });
});

describe("integración con el build y la guía", () => {
  it("el script sigue existiendo, pero ya no corre antes del build (la validación pasó a la API)", () => {
    const pkg = JSON.parse(readFileSync(join(raiz, "package.json"), "utf8"));
    expect(pkg.scripts.prebuild).toBeUndefined();
    expect(pkg.scripts.build).not.toContain("validar-contenido");
    expect(existsSync(script)).toBe(true);
  });

  it("contenido/LEEME.md existe y no contiene la palabra sorteo", () => {
    const f = join(raiz, "contenido", "LEEME.md");
    expect(existsSync(f)).toBe(true);
    expect(readFileSync(f, "utf8")).not.toMatch(/sorteo/i);
  });
});
