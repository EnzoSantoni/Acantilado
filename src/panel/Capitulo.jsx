import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import CapituloDelSitio from "../components/Capitulo";
import Versalitas from "../components/Versalitas";
import { aRomano } from "../utils/romanos";
import { pedir } from "./api";
import { Area, Aviso, Boton, Campo, Selector } from "./componentes";
import { aArgentina, etiquetaEstado, fechaLarga } from "./fechas";
import { cursiva, separador } from "./formato";
import { textos } from "./textos";
import { textoDeError, useCarga } from "./useCarga";

const t = textos.editor;
const ESTADOS = ["borrador", "programado", "publicado", "pausado"];
const ESPERA_AUTOGUARDADO = 2000;
const ESPERA_REINTENTO = 5000;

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

const botonChico =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-none border border-filete bg-transparent px-4 font-[inherit] text-[17px] text-acento hover:text-acento-hover disabled:cursor-default disabled:text-secundario";

function Seccion({ titulo, children }) {
  return (
    <section className="mt-10 border-t border-filete pt-6">
      <h2 className="m-0 mb-4 text-[21px] font-normal text-texto">{titulo}</h2>
      {children}
    </section>
  );
}

function Estado({ cap, guardar, alCambiar }) {
  const { setSesion } = useOutletContext();
  const [estado, setEstado] = useState(cap.estado);
  const [cuando, setCuando] = useState(aArgentina(cap.publicarEn));
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);

  // Sigue a los datos nuevos sin remontar (así el aviso se ve).
  const clave = `${cap.estado}|${cap.publicarEn}`;
  const [claveVista, setClaveVista] = useState(clave);
  if (clave !== claveVista) {
    setClaveVista(clave);
    setEstado(cap.estado);
    setCuando(aArgentina(cap.publicarEn));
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
    // Lo escrito se guarda antes: al programar, la copia que sale es la del borrador.
    if (!(await guardar())) {
      setEnviando(false);
      setAviso({ tipo: "error", texto: textos.errorRed });
      return;
    }
    const cuerpo = estado === "programado" ? { estado, publicarEn: cuando } : { estado };
    const { r, error } = await correr(setSesion, () =>
      pedir("PUT", `/api/panel/capitulos/${cap.id}/estado`, cuerpo),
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
        {t.estadoActual}: {etiquetaEstado(cap)}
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

function PublicarCambios({ cap, difiere, guardar, alCambiar }) {
  const { setSesion } = useOutletContext();
  const [modo, setModo] = useState("ahora");
  const [cuando, setCuando] = useState("");
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [ahora] = useState(() => Date.now());
  const programados = cap.cambiosEn && Date.parse(cap.cambiosEn) > ahora;

  async function enviar(e) {
    e.preventDefault();
    setAviso(null);
    if (modo === "fecha" && !cuando) {
      setAviso({ tipo: "error", texto: t.faltaFecha });
      return;
    }
    const frase = modo === "fecha" ? t.confirmaCambiosFecha(fechaLarga(cuando)) : t.confirmaCambiosAhora;
    if (!window.confirm(frase)) return;
    setEnviando(true);
    if (!(await guardar())) {
      setEnviando(false);
      setAviso({ tipo: "error", texto: textos.errorRed });
      return;
    }
    const { r, error } = await correr(setSesion, () =>
      pedir("POST", `/api/panel/capitulos/${cap.id}/publicar-cambios`, modo === "fecha" ? { en: cuando } : {}),
    );
    setEnviando(false);
    if (error) setAviso({ tipo: "error", texto: error });
    else if (r?.status === 200) {
      setAviso({ tipo: "ok", texto: modo === "fecha" ? t.cambiosProgramadosOk : t.cambiosPublicados });
      alCambiar();
    } else if (r) setAviso({ tipo: "error", texto: textoDeError(r) });
  }

  return (
    <form onSubmit={enviar} noValidate className="mt-10 border-t border-filete pt-6">
      <h2 className="m-0 mb-2 text-[21px] font-normal text-texto">{t.publicarCambios}</h2>
      {difiere && <p className="m-0 mb-5 text-[19px] leading-[1.5] text-parrafo">{t.editandoCambios}</p>}
      {programados && (
        <p className="m-0 mb-5 text-[17px] text-parrafo">
          {t.cambiosProgramados(fechaLarga(aArgentina(cap.cambiosEn)))}
        </p>
      )}
      {difiere && (
        <>
          <Selector etiqueta={t.cuando} value={modo} onChange={(e) => setModo(e.target.value)}>
            <option value="ahora">{t.ahora}</option>
            <option value="fecha">{t.enUnaFecha}</option>
          </Selector>
          {modo === "fecha" && (
            <Campo
              etiqueta={t.fechaCambios}
              ayuda={t.publicarEnAyuda}
              type="datetime-local"
              value={cuando}
              onChange={(e) => setCuando(e.target.value)}
            />
          )}
        </>
      )}
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      {difiere && <Boton disabled={enviando}>{t.publicarCambios}</Boton>}
    </form>
  );
}

function ListaVersiones({ cap, guardar, alRestaurar }) {
  const { setSesion } = useOutletContext();
  const { res, recargar } = useCarga(`/api/panel/capitulos/${cap.id}/versiones`);
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  // { id, estado: "cargando" | "ok" | "error", datos, error }
  const [viendo, setViendo] = useState(null);

  async function ver(v) {
    if (viendo?.id === v.id) {
      setViendo(null);
      return;
    }
    setViendo({ id: v.id, estado: "cargando" });
    const { r, error } = await correr(setSesion, () => pedir("GET", `/api/panel/capitulos/${cap.id}/versiones/${v.id}`));
    if (error) setViendo({ id: v.id, estado: "error", error });
    else if (r?.status === 200) setViendo({ id: v.id, estado: "ok", datos: r.datos });
    else if (r) setViendo({ id: v.id, estado: "error", error: textoDeError(r) });
    else setViendo(null);
  }

  async function volver(v) {
    setAviso(null);
    if (!window.confirm(t.confirmaRestaurar(fechaLarga(aArgentina(v.guardada))))) return;
    setOcupado(true);
    // Lo pendiente se guarda antes, para que no pise la versión que vuelve.
    if (!(await guardar())) {
      setOcupado(false);
      setAviso({ tipo: "error", texto: textos.errorRed });
      return;
    }
    const { r, error } = await correr(setSesion, () =>
      pedir("POST", `/api/panel/capitulos/${cap.id}/versiones/${v.id}/restaurar`),
    );
    setOcupado(false);
    if (error) setAviso({ tipo: "error", texto: error });
    else if (r?.status === 200) {
      alRestaurar(r.datos);
      setAviso({ tipo: "ok", texto: t.versionRestaurada });
      recargar();
    } else if (r) setAviso({ tipo: "error", texto: textoDeError(r) });
  }

  if (!res) return <p role="status" className="m-0 text-[17px] text-secundario">{textos.cargando}</p>;
  if (res.red) return <Aviso>{textos.errorRed}</Aviso>;
  if (res.status !== 200) return <Aviso>{textoDeError(res)}</Aviso>;
  const lista = Array.isArray(res.datos) ? res.datos : [];
  return (
    <>
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      {lista.length === 0 ? (
        <p className="m-0 text-[19px] text-parrafo">{t.sinVersiones}</p>
      ) : (
        <ul className="m-0 list-none border-t border-filete p-0">
          {lista.map((v) => (
            <li key={v.id} className="border-b border-filete py-2">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <span>
                  <span className="block text-[19px] leading-[1.3] text-texto">
                    {fechaLarga(aArgentina(v.guardada))}
                  </span>
                  <span className="block text-[16px] text-secundario">
                    {t.motivos[v.motivo] ?? v.motivo} · {t.palabras(v.palabras)}
                  </span>
                </span>
                <span className="flex flex-wrap gap-2">
                  <button type="button" className={botonChico} onClick={() => ver(v)}>
                    {viendo?.id === v.id ? t.ocultarVersion : t.verVersion}
                  </button>
                  {viendo?.id !== v.id && (
                    <button type="button" className={botonChico} disabled={ocupado} onClick={() => volver(v)}>
                      {t.volverVersion}
                    </button>
                  )}
                </span>
              </div>
              {viendo?.id === v.id && (
                <div className="mt-4">
                  {viendo.estado === "cargando" && (
                    <p role="status" className="m-0 text-[17px] text-secundario">{t.cargandoVersion}</p>
                  )}
                  {viendo.estado === "error" && <Aviso>{viendo.error}</Aviso>}
                  {viendo.estado === "ok" && (
                    <>
                      <div className="mx-auto mb-5 max-w-[620px]">
                        <CapituloDelSitio
                          numero={cap.numero}
                          titulo={viendo.datos.titulo || null}
                          texto={viendo.datos.texto ?? ""}
                          nivel="h4"
                        />
                      </div>
                      <button type="button" className={botonChico} disabled={ocupado} onClick={() => volver(v)}>
                        {t.volverVersion}
                      </button>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Editor({ cap, recargar }) {
  const { setSesion } = useOutletContext();
  const navigate = useNavigate();
  const ruta = `/api/panel/capitulos/${cap.id}/borrador`;
  const [titulo, setTitulo] = useState(cap.borrador?.titulo ?? "");
  const [texto, setTexto] = useState(cap.borrador?.texto ?? "");
  // { tipo: "guardado", hora } | { tipo: "guardando" } | { tipo: "red" } | { tipo: "error", texto }
  const [guardado, setGuardado] = useState({ tipo: "guardado", hora: null });
  const [verHistorial, setVerHistorial] = useState(false);
  const [verPrevia, setVerPrevia] = useState(false);
  const [errorBorrar, setErrorBorrar] = useState(null);
  const [borrando, setBorrando] = useState(false);

  const actual = useRef({ titulo, texto }); // lo que hay en pantalla
  const ultimo = useRef({ titulo, texto }); // lo último que confirmó el servidor
  const temporizador = useRef(null);
  const enVuelo = useRef(null);
  const borrado = useRef(false);
  const area = useRef(null);
  const seleccion = useRef(null);
  const capRef = useRef(cap);
  capRef.current = cap;
  const recargarRef = useRef(recargar);
  recargarRef.current = recargar;

  const hayCambios = () =>
    actual.current.titulo.trim() !== ultimo.current.titulo.trim() || actual.current.texto !== ultimo.current.texto;

  async function enviar(foto) {
    try {
      const r = await pedir("PUT", ruta, { titulo: foto.titulo, texto: foto.texto });
      if (r.status === 200) return { ok: true };
      if (r.status === 401) {
        setSesion(null);
        return { ok: false, sesion: true };
      }
      return { ok: false, texto: textoDeError(r) };
    } catch {
      return { ok: false, red: true };
    }
  }

  // Guarda lo que haya sin guardar. Devuelve true si no queda nada pendiente.
  async function guardar() {
    clearTimeout(temporizador.current);
    while (enVuelo.current) await enVuelo.current;
    if (!hayCambios()) return true;
    const foto = { ...actual.current };
    setGuardado({ tipo: "guardando" });
    const promesa = enviar(foto);
    enVuelo.current = promesa;
    const res = await promesa;
    enVuelo.current = null;
    if (res.ok) {
      ultimo.current = foto;
      setGuardado({ tipo: "guardado", hora: aArgentina(new Date().toISOString()).slice(11, 16) });
      if (hayCambios()) return guardar();
      const c = capRef.current;
      // Un "Publicar cambios" programado que ya llegó: el servidor lo fija en el autoguardado.
      if (c.cambiosEn && Date.parse(c.cambiosEn) <= Date.now()) recargarRef.current();
      return true;
    }
    if (res.sesion) return false;
    if (res.red) {
      setGuardado({ tipo: "red" });
      temporizador.current = setTimeout(guardar, ESPERA_REINTENTO);
    } else {
      setGuardado({ tipo: "error", texto: res.texto });
    }
    return false;
  }

  function programar() {
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(guardar, ESPERA_AUTOGUARDADO);
  }

  function cambiarTitulo(valor) {
    actual.current = { ...actual.current, titulo: valor };
    setTitulo(valor);
    programar();
  }

  function cambiarTexto(valor) {
    actual.current = { ...actual.current, texto: valor };
    setTexto(valor);
    programar();
  }

  function formatear(fn) {
    const a = area.current;
    const r = fn(actual.current.texto, a.selectionStart, a.selectionEnd);
    seleccion.current = r;
    cambiarTexto(r.texto);
  }

  // Después de un botón de formato, el foco y la selección vuelven al texto.
  useLayoutEffect(() => {
    const s = seleccion.current;
    if (!s || !area.current) return;
    seleccion.current = null;
    area.current.focus();
    area.current.setSelectionRange(s.ini, s.fin);
  }, [texto]);

  // Al salir de la pantalla, lo que falte guardar se manda igual.
  useEffect(() => {
    const pendiente = actual;
    const confirmado = ultimo;
    const hecho = borrado;
    const timer = temporizador;
    return () => {
      clearTimeout(timer.current);
      const a = pendiente.current;
      const u = confirmado.current;
      if (hecho.current) return;
      if (a.titulo.trim() !== u.titulo.trim() || a.texto !== u.texto) {
        pedir("PUT", ruta, { titulo: a.titulo, texto: a.texto }).catch(() => {});
      }
    };
  }, [ruta]);

  // Si cierra la pestaña con algo sin guardar, el navegador pregunta.
  useEffect(() => {
    const avisar = (e) => {
      if (hayCambios()) e.preventDefault();
    };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  });

  function alRestaurar(c) {
    const nuevo = { titulo: c.borrador?.titulo ?? "", texto: c.borrador?.texto ?? "" };
    clearTimeout(temporizador.current);
    actual.current = nuevo;
    ultimo.current = nuevo;
    setTitulo(nuevo.titulo);
    setTexto(nuevo.texto);
    setGuardado({ tipo: "guardado", hora: aArgentina(new Date().toISOString()).slice(11, 16) });
    recargar();
  }

  async function borrar() {
    setErrorBorrar(null);
    if (!window.confirm(t.confirmaBorrar(cap.numero))) return;
    setBorrando(true);
    const { r, error } = await correr(setSesion, () => pedir("DELETE", `/api/panel/capitulos/${cap.id}`));
    setBorrando(false);
    if (error) setErrorBorrar(error);
    else if (r?.status === 204) {
      borrado.current = true;
      navigate(`/panel/entregas/${cap.entrega?.id ?? ""}`);
    } else if (r) setErrorBorrar(textoDeError(r));
  }

  const publicado = cap.estadoEfectivo === "publicado" && cap.publicado;
  const difiere =
    !!publicado &&
    ((titulo.trim() || null) !== (cap.publicado.titulo ?? null) || texto !== cap.publicado.texto);

  let linea = null;
  if (guardado.tipo === "guardando") linea = t.guardando;
  else if (guardado.tipo === "red") linea = t.sinConexion;
  else if (guardado.tipo === "error") linea = guardado.texto;
  else if (guardado.hora) linea = t.guardadoA(guardado.hora);

  return (
    <>
      <Campo
        etiqueta={t.titulo}
        ayuda={t.tituloAyuda}
        type="text"
        value={titulo}
        onChange={(e) => cambiarTitulo(e.target.value)}
      />
      <div className="mb-2 flex flex-wrap gap-2">
        <button
          type="button"
          className={botonChico}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => formatear(cursiva)}
        >
          <em>{t.cursiva}</em>
        </button>
        <button
          type="button"
          className={botonChico}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => formatear(separador)}
        >
          {t.separador}
        </button>
      </div>
      <Area
        ref={area}
        etiqueta={t.texto}
        rows={16}
        value={texto}
        onChange={(e) => cambiarTexto(e.target.value)}
      />
      {linea && (
        <p
          role={guardado.tipo === "guardado" || guardado.tipo === "guardando" ? "status" : "alert"}
          className={`m-0 -mt-3 mb-5 text-[16px] ${guardado.tipo === "red" || guardado.tipo === "error" ? "text-acento-hover" : "text-secundario"}`}
        >
          {linea}
        </p>
      )}

      <Estado cap={cap} guardar={guardar} alCambiar={recargar} />
      {publicado && <PublicarCambios cap={cap} difiere={difiere} guardar={guardar} alCambiar={recargar} />}

      <Seccion titulo={t.historial}>
        <button type="button" className={`${botonChico} mb-5`} onClick={() => setVerHistorial((v) => !v)}>
          {verHistorial ? t.ocultarHistorial : t.verHistorial}
        </button>
        {verHistorial && <ListaVersiones cap={cap} guardar={guardar} alRestaurar={alRestaurar} />}
      </Seccion>

      <Seccion titulo={t.vistaPrevia}>
        <button type="button" className={`${botonChico} mb-8`} onClick={() => setVerPrevia((v) => !v)}>
          {verPrevia ? t.ocultarVistaPrevia : t.verVistaPrevia}
        </button>
        {verPrevia && (
          <div className="mx-auto max-w-[620px]">
            <CapituloDelSitio numero={cap.numero} titulo={titulo.trim() || null} texto={texto} nivel="h3" />
          </div>
        )}
      </Seccion>

      <div className="mt-10 border-t border-filete pt-6">
        {errorBorrar && <Aviso>{errorBorrar}</Aviso>}
        <Boton type="button" disabled={borrando} onClick={borrar}>
          {t.borrar}
        </Boton>
      </div>
    </>
  );
}

export default function Capitulo() {
  const { id } = useParams();
  const { res, recargar } = useCarga(`/api/panel/capitulos/${id}`);

  let cuerpo;
  let volver = "/panel/entregas";
  if (res?.red) cuerpo = <Aviso>{textos.errorRed}</Aviso>;
  else if (res && res.status === 404) cuerpo = <Aviso>{t.noExiste}</Aviso>;
  else if (res && res.status !== 200) cuerpo = <Aviso>{textoDeError(res)}</Aviso>;
  else if (!res) cuerpo = <p role="status" className="m-0 text-[17px] text-secundario">{textos.cargando}</p>;
  else {
    const c = res.datos;
    if (c.entrega) volver = `/panel/entregas/${c.entrega.id}`;
    cuerpo = (
      <>
        <h1 className="m-0 mb-8 text-[28px] font-normal text-texto">
          {t.capitulo} {c.numero}
          {c.entrega && <Versalitas className="ml-3">{`${t.entrega} ${aRomano(c.entrega.numero)}`}</Versalitas>}
        </h1>
        <Editor key={c.id} cap={c} recargar={recargar} />
      </>
    );
  }

  return (
    <>
      <p className="m-0 mb-4">
        <Link to={volver} className="inline-flex min-h-11 items-center text-[17px] text-acento no-underline hover:text-acento-hover">
          ← {t.volver}
        </Link>
      </p>
      {cuerpo}
    </>
  );
}
