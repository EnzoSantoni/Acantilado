import { useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { aRomano } from "../utils/romanos";
import { pedir } from "./api";
import { Area, Aviso, Boton, Campo, Selector } from "./componentes";
import { aArgentina, etiquetaEstado, fechaLarga } from "./fechas";
import { textos } from "./textos";
import { textoDeError, useCarga } from "./useCarga";

const t = textos.entrega;
const ESTADOS = ["borrador", "programado", "publicado", "pausado"];

// Corre un pedido: 401 vuelve al formulario de entrada, el resto devuelve { r } o { error }.
async function correr(setSesion, hacer) {
  try {
    const r = await hacer();
    if (r.status === 401) {
      setSesion(null);
      return { error: null };
    }
    return { r };
  } catch {
    return { error: textos.errorRed };
  }
}

function Datos({ entrega, alGuardar }) {
  const { setSesion } = useOutletContext();
  const [f, setF] = useState({
    numero: String(entrega.numero),
    titulo: entrega.titulo ?? "",
    fecha: aArgentina(entrega.fecha).slice(0, 10),
    mesPrevisto: entrega.mesPrevisto ?? "",
    rango: entrega.rango ?? "",
    lectura: entrega.lectura ?? "",
    cierre1: entrega.cierre[0] ?? "",
    cierre2: entrega.cierre[1] ?? "",
    colofon: entrega.colofon ?? "",
  });
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const palabras = Number(entrega.palabras) || 0;
  const minutos = Math.max(1, Math.ceil(palabras / 230));
  const sugerida = palabras > 0 ? `${minutos} ${minutos === 1 ? "minuto" : "minutos"} de lectura` : null;
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  async function enviar(e) {
    e.preventDefault();
    setAviso(null);
    if (!/^\d+$/.test(f.numero.trim()) || Number(f.numero) < 1) {
      setAviso({ tipo: "error", texto: t.numeroInvalido });
      return;
    }
    const c1 = f.cierre1.trim();
    const c2 = f.cierre2.trim();
    if (Boolean(c1) !== Boolean(c2)) {
      setAviso({ tipo: "error", texto: t.cierreIncompleto });
      return;
    }
    setEnviando(true);
    const { r, error } = await correr(setSesion, () =>
      pedir("PUT", `/api/panel/entregas/${entrega.id}`, {
        numero: Number(f.numero),
        titulo: f.titulo,
        fecha: f.fecha || null,
        mesPrevisto: f.mesPrevisto,
        rango: f.rango,
        lectura: f.lectura,
        cierre: c1 ? [c1, c2] : [],
        colofon: f.colofon,
      }),
    );
    setEnviando(false);
    if (error) setAviso({ tipo: "error", texto: error });
    else if (r?.status === 200) {
      setAviso({ tipo: "ok", texto: t.guardado });
      alGuardar();
    } else if (r) setAviso({ tipo: "error", texto: textoDeError(r) });
  }

  return (
    <form onSubmit={enviar} noValidate>
      <h2 className="m-0 mb-5 text-[21px] font-normal text-texto">{t.datos}</h2>
      <Campo etiqueta={t.numero} type="number" inputMode="numeric" min={1} {...campo("numero")} />
      <Campo etiqueta={t.titulo} type="text" {...campo("titulo")} />
      <Campo etiqueta={t.fecha} type="date" {...campo("fecha")} />
      <Campo etiqueta={t.mesPrevisto} ayuda={t.mesAyuda} type="text" {...campo("mesPrevisto")} />
      <Campo etiqueta={t.rango} ayuda={t.rangoAyuda} type="text" {...campo("rango")} />
      <Campo etiqueta={t.lectura} ayuda={t.lecturaAyuda} type="text" {...campo("lectura")} />
      {sugerida && sugerida !== f.lectura && (
        <div className="mb-5 -mt-2">
          <p className="m-0 mb-2 text-[16px] text-secundario">{t.lecturaSugerida(minutos, entrega.palabras)}</p>
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-none border border-filete bg-transparent px-4 font-[inherit] text-[17px] text-acento hover:text-acento-hover"
            onClick={() => setF({ ...f, lectura: sugerida })}
          >
            {t.usarSugerencia}
          </button>
        </div>
      )}
      <Campo etiqueta={t.cierre1} ayuda={t.cierreAyuda} type="text" {...campo("cierre1")} />
      <Campo etiqueta={t.cierre2} type="text" {...campo("cierre2")} />
      <Area etiqueta={t.colofon} {...campo("colofon")} />
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      <Boton disabled={enviando}>{enviando ? t.guardando : t.guardar}</Boton>
    </form>
  );
}

function Estado({ entrega, alCambiar }) {
  const { setSesion } = useOutletContext();
  const [estado, setEstado] = useState(entrega.estado);
  const [cuando, setCuando] = useState(aArgentina(entrega.publicarEn));
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);

  // Sigue a los datos nuevos sin remontar el componente (así el aviso "Listo" se ve).
  const clave = `${entrega.estado}|${entrega.publicarEn}`;
  const [claveVista, setClaveVista] = useState(clave);
  if (clave !== claveVista) {
    setClaveVista(clave);
    setEstado(entrega.estado);
    setCuando(aArgentina(entrega.publicarEn));
  }

  async function enviar(e) {
    e.preventDefault();
    setAviso(null);
    if (estado === "programado" && !cuando) {
      setAviso({ tipo: "error", texto: t.faltaFecha });
      return;
    }
    const confirma = t.confirmaEstado[estado];
    const frase = typeof confirma === "function" ? confirma(fechaLarga(cuando)) : confirma;
    if (!window.confirm(frase)) return;
    setEnviando(true);
    const cuerpo = estado === "programado" ? { estado, publicarEn: cuando } : { estado };
    const { r, error } = await correr(setSesion, () =>
      pedir("PUT", `/api/panel/entregas/${entrega.id}/estado`, cuerpo),
    );
    setEnviando(false);
    if (error) setAviso({ tipo: "error", texto: error });
    else if (r?.status === 200) {
      setAviso({ tipo: "ok", texto: t.estadoGuardado });
      alCambiar();
    } else if (r) setAviso({ tipo: "error", texto: textoDeError(r) });
  }

  return (
    <form onSubmit={enviar} noValidate className="mt-10 border-t border-filete pt-6">
      <h2 className="m-0 mb-2 text-[21px] font-normal text-texto">{t.estado}</h2>
      <p className="m-0 mb-5 text-[17px] text-secundario">
        {t.estadoActual}: {etiquetaEstado(entrega)}
      </p>
      <Selector etiqueta={t.estado} value={estado} onChange={(e) => setEstado(e.target.value)}>
        {ESTADOS.map((s) => (
          <option key={s} value={s}>
            {textos.estados[s]}
          </option>
        ))}
      </Selector>
      {estado === "programado" && (
        <Campo
          etiqueta={t.publicarEn}
          ayuda={t.publicarEnAyuda}
          type="datetime-local"
          value={cuando}
          onChange={(e) => setCuando(e.target.value)}
        />
      )}
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      <Boton disabled={enviando}>{t.cambiarEstado}</Boton>
    </form>
  );
}

function Capitulos({ entrega, alCambiar }) {
  const { setSesion } = useOutletContext();
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const lista = entrega.capitulos;

  async function accion(hacer, alOk) {
    setAviso(null);
    setOcupado(true);
    const { r, error } = await correr(setSesion, hacer);
    setOcupado(false);
    if (error) setAviso(error);
    else if (r && alOk(r.status)) alCambiar();
    else if (r) setAviso(textoDeError(r));
  }

  const crear = () =>
    accion(
      () => pedir("POST", `/api/panel/entregas/${entrega.id}/capitulos`, {}),
      (s) => s === 201,
    );

  function mover(i, delta) {
    const nueva = lista.slice();
    [nueva[i], nueva[i + delta]] = [nueva[i + delta], nueva[i]];
    const numeros = lista.map((c) => c.numero);
    // Los capítulos publicados que cambian de número cambian de dirección.
    const afectados = nueva
      .map((c, k) => ({ c, numero: numeros[k] }))
      .filter(({ c, numero }) => c.numero !== numero && c.estadoEfectivo === "publicado")
      .map(({ c }) => `${t.capitulo.toLowerCase()} ${c.numero}`);
    if (afectados.length > 0 && !window.confirm(t.confirmaOrden(afectados.join(" y ")))) return;
    accion(
      () =>
        pedir("PUT", `/api/panel/entregas/${entrega.id}/orden`, { capitulos: nueva.map((c) => c.id) }),
      (s) => s === 200,
    );
  }

  const botonMover =
    "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-none border border-filete bg-transparent px-3 font-[inherit] text-[16px] text-acento hover:text-acento-hover disabled:cursor-default disabled:text-secundario";

  return (
    <section className="mt-10 border-t border-filete pt-6">
      <h2 className="m-0 mb-5 text-[21px] font-normal text-texto">{t.capitulos}</h2>
      {lista.length === 0 ? (
        <p className="m-0 mb-5 text-[19px] text-parrafo">{t.sinCapitulos}</p>
      ) : (
        <ul className="m-0 mb-5 list-none border-t border-filete p-0">
          {lista.map((c, i) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 border-b border-filete">
              <Link
                to={`/panel/capitulos/${c.id}`}
                className="block min-h-11 flex-1 py-3 text-texto no-underline hover:text-acento-hover"
              >
                <span className="block text-[19px] leading-[1.3]">
                  {t.capitulo} {c.numero} · {c.titulo || t.sinTituloCapitulo}
                </span>
                <span className="block text-[16px] text-secundario">{etiquetaEstado(c)}</span>
                <span className="block text-[16px] text-secundario">
                  {[
                    ["👁", textos.estadisticas.visitas, c.visitas],
                    ["📖", textos.estadisticas.lecturas, c.lecturas],
                    ["♥", textos.estadisticas.likes, c.likes],
                  ].map(([icono, nombre, n], k) => (
                    <span key={nombre}>
                      {k > 0 && " · "}
                      <span aria-hidden="true">{icono} </span>
                      <span className="sr-only">{nombre}: </span>
                      {n ?? 0}
                    </span>
                  ))}
                </span>
              </Link>
              <span className="flex gap-2 py-2">
                <button type="button" className={botonMover} disabled={ocupado || i === 0} onClick={() => mover(i, -1)}>
                  {t.subir}
                </button>
                <button
                  type="button"
                  className={botonMover}
                  disabled={ocupado || i === lista.length - 1}
                  onClick={() => mover(i, 1)}
                >
                  {t.bajar}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {aviso && <Aviso>{aviso}</Aviso>}
      <Boton type="button" disabled={ocupado} onClick={crear}>
        {t.crearCapitulo}
      </Boton>
    </section>
  );
}

function Borrar({ entrega }) {
  const { setSesion } = useOutletContext();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function borrar() {
    setError(null);
    if (!window.confirm(t.confirmaBorrar(aRomano(entrega.numero)))) return;
    setEnviando(true);
    const { r, error: red } = await correr(setSesion, () => pedir("DELETE", `/api/panel/entregas/${entrega.id}`));
    setEnviando(false);
    if (red) setError(red);
    else if (r?.status === 204) navigate("/panel/entregas");
    else if (r) setError(textoDeError(r));
  }

  return (
    <div className="mt-10 border-t border-filete pt-6">
      {error && <Aviso>{error}</Aviso>}
      <Boton type="button" disabled={enviando} onClick={borrar}>
        {t.borrar}
      </Boton>
    </div>
  );
}

export default function Entrega() {
  const { id } = useParams();
  const { res, recargar } = useCarga(`/api/panel/entregas/${id}`);

  let cuerpo;
  if (res?.red) cuerpo = <Aviso>{textos.errorRed}</Aviso>;
  else if (res && res.status === 404) cuerpo = <Aviso>{t.noExiste}</Aviso>;
  else if (res && res.status !== 200) cuerpo = <Aviso>{textoDeError(res)}</Aviso>;
  else if (!res) cuerpo = <p role="status" className="m-0 text-[17px] text-secundario">{textos.cargando}</p>;
  else {
    const e = res.datos;
    cuerpo = (
      <>
        <h1 className="m-0 mb-8 text-[28px] font-normal text-texto">
          {t.entrega} {aRomano(e.numero)}
          {e.titulo ? ` · ${e.titulo}` : ""}
        </h1>
        <Datos key={e.id} entrega={e} alGuardar={recargar} />
        <Estado key={e.id} entrega={e} alCambiar={recargar} />
        <Capitulos entrega={e} alCambiar={recargar} />
        <Borrar entrega={e} />
      </>
    );
  }

  return (
    <>
      <p className="m-0 mb-4">
        <Link to="/panel/entregas" className="inline-flex min-h-11 items-center text-[17px] text-acento no-underline hover:text-acento-hover">
          ← {t.volver}
        </Link>
      </p>
      {cuerpo}
    </>
  );
}
