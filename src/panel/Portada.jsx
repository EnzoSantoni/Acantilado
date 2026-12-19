import { useState } from "react";
import { useOutletContext } from "react-router";
import { pedir } from "./api";
import { Area, Aviso, Boton, Campo } from "./componentes";
import { textos } from "./textos";
import { textoDeError, useCarga } from "./useCarga";

const t = textos.portada;
const botonChico =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-none border border-filete bg-transparent px-3 font-[inherit] text-[16px] text-acento hover:text-acento-hover disabled:cursor-default disabled:text-secundario";

// Corre un pedido: 401 vuelve al formulario de entrada; devuelve { r } o { error }.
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

function Textos({ datos }) {
  const { setSesion } = useOutletContext();
  const [f, setF] = useState({
    lineaSuperior: datos.lineaSuperior ?? "",
    frase: datos.frase ?? "",
    concepto1: datos.concepto?.[0] ?? "",
    concepto2: datos.concepto?.[1] ?? "",
    cajaTitulo: datos.cajaTitulo ?? "",
    cajaParrafo: datos.cajaParrafo ?? "",
    calleIntro: datos.calleIntro ?? "",
    calleCierre: datos.calleCierre ?? "",
    pie: datos.pie ?? "",
  });
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  async function enviar(e) {
    e.preventDefault();
    setAviso(null);
    setEnviando(true);
    const { concepto1, concepto2, ...resto } = f;
    const { r, error } = await correr(setSesion, () =>
      pedir("PUT", "/api/panel/portada", { ...resto, concepto: [concepto1, concepto2] }),
    );
    setEnviando(false);
    if (error) setAviso({ tipo: "error", texto: error });
    else if (r?.status === 200) setAviso({ tipo: "ok", texto: t.guardado });
    else if (r) setAviso({ tipo: "error", texto: textoDeError(r) });
  }

  return (
    <form onSubmit={enviar} noValidate>
      <h2 className="m-0 mb-2 text-[21px] font-normal text-texto">{t.textos}</h2>
      <p className="m-0 mb-5 text-[17px] text-secundario">{t.ayudaTextos}</p>
      <Campo etiqueta={t.lineaSuperior} type="text" {...campo("lineaSuperior")} />
      <Campo etiqueta={t.frase} type="text" {...campo("frase")} />
      <Area etiqueta={t.concepto1} {...campo("concepto1")} />
      <Area etiqueta={t.concepto2} {...campo("concepto2")} />
      <Campo etiqueta={t.cajaTitulo} type="text" {...campo("cajaTitulo")} />
      <Area etiqueta={t.cajaParrafo} {...campo("cajaParrafo")} />
      <Area etiqueta={t.calleIntro} {...campo("calleIntro")} />
      <Area etiqueta={t.calleCierre} {...campo("calleCierre")} />
      <Area etiqueta={t.pie} {...campo("pie")} />
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
      <Boton disabled={enviando}>{enviando ? t.guardando : t.guardar}</Boton>
    </form>
  );
}

// Formulario de un lugar (nuevo o en edición).
function FormLugar({ inicial, textoBoton, textoOcupado, alEnviar, alCancelar }) {
  const [f, setF] = useState({
    lugar: inicial?.lugar ?? "",
    detalle: inicial?.detalle ?? "",
    fecha: inicial?.fecha ?? "",
  });
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  async function enviar(e) {
    e.preventDefault();
    setAviso(null);
    if (!f.lugar.trim() || !f.fecha.trim()) {
      setAviso(t.faltaLugar);
      return;
    }
    setEnviando(true);
    const error = await alEnviar({ lugar: f.lugar, detalle: f.detalle, fecha: f.fecha });
    setEnviando(false);
    if (error) setAviso(error);
    else if (!inicial) setF({ lugar: "", detalle: "", fecha: "" });
  }

  return (
    <form onSubmit={enviar} noValidate>
      <Campo etiqueta={t.lugar} type="text" {...campo("lugar")} />
      <Campo etiqueta={t.detalle} type="text" {...campo("detalle")} />
      <Campo etiqueta={t.fecha} ayuda={t.fechaAyuda} type="text" {...campo("fecha")} />
      {aviso && <Aviso>{aviso}</Aviso>}
      <div className="flex flex-wrap gap-2">
        <Boton disabled={enviando}>{enviando ? textoOcupado : textoBoton}</Boton>
        {alCancelar && (
          <Boton type="button" disabled={enviando} onClick={alCancelar}>
            {t.cancelar}
          </Boton>
        )}
      </div>
    </form>
  );
}

function Lugares() {
  const { setSesion } = useOutletContext();
  const { res, recargar } = useCarga("/api/panel/lugares");
  const [editando, setEditando] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  if (res?.red) return <Aviso>{textos.errorRed}</Aviso>;
  if (res && res.status !== 200) return <Aviso>{textoDeError(res)}</Aviso>;
  if (!res) return <p role="status" className="m-0 text-[17px] text-secundario">{textos.cargando}</p>;
  const lista = res.datos;

  // Devuelve un texto de error o null si salió bien.
  async function accion(hacer, estados) {
    const { r, error } = await correr(setSesion, hacer);
    if (error) return error;
    if (!r) return null;
    if (estados.includes(r.status)) {
      recargar();
      return null;
    }
    return textoDeError(r);
  }

  async function aparte(hacer, estados) {
    setAviso(null);
    setOcupado(true);
    const error = await accion(hacer, estados);
    setOcupado(false);
    if (error) setAviso(error);
  }

  function mover(i, delta) {
    const nueva = lista.slice();
    [nueva[i], nueva[i + delta]] = [nueva[i + delta], nueva[i]];
    aparte(() => pedir("PUT", "/api/panel/lugares/orden", { lugares: nueva.map((l) => l.id) }), [200]);
  }

  function borrar(l) {
    if (!window.confirm(t.confirmaBorrar(l.lugar))) return;
    aparte(() => pedir("DELETE", `/api/panel/lugares/${l.id}`), [200]);
  }

  return (
    <>
      {lista.length === 0 ? (
        <p className="m-0 mb-5 text-[19px] text-parrafo">{t.sinLugares}</p>
      ) : (
        <ul className="m-0 mb-5 list-none border-t border-filete p-0">
          {lista.map((l, i) => (
            <li key={l.id} className="border-b border-filete py-3">
              {editando === l.id ? (
                <FormLugar
                  inicial={l}
                  textoBoton={t.guardarLugar}
                  textoOcupado={t.guardando}
                  alCancelar={() => setEditando(null)}
                  alEnviar={async (cuerpo) => {
                    const error = await accion(() => pedir("PUT", `/api/panel/lugares/${l.id}`, cuerpo), [200]);
                    if (!error) setEditando(null);
                    return error;
                  }}
                />
              ) : (
                <>
                  <p className="m-0 text-[19px] leading-[1.3] text-texto">{l.lugar}</p>
                  {l.detalle && <p className="m-0 text-[17px] text-parrafo">{l.detalle}</p>}
                  <p className="m-0 text-[16px] text-secundario">{l.fecha}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className={botonChico} disabled={ocupado || i === 0} onClick={() => mover(i, -1)}>
                      {t.subir}
                    </button>
                    <button
                      type="button"
                      className={botonChico}
                      disabled={ocupado || i === lista.length - 1}
                      onClick={() => mover(i, 1)}
                    >
                      {t.bajar}
                    </button>
                    <button type="button" className={botonChico} disabled={ocupado} onClick={() => setEditando(l.id)}>
                      {t.editar}
                    </button>
                    <button type="button" className={botonChico} disabled={ocupado} onClick={() => borrar(l)}>
                      {t.borrar}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {aviso && <Aviso>{aviso}</Aviso>}
      <h3 className="m-0 mb-5 text-[19px] font-normal text-texto">{t.agregar}</h3>
      <FormLugar
        textoBoton={t.agregar}
        textoOcupado={t.agregando}
        alEnviar={(cuerpo) => accion(() => pedir("POST", "/api/panel/lugares", cuerpo), [201])}
      />
    </>
  );
}

export default function Portada() {
  const { res } = useCarga("/api/panel/portada");

  let textosPortada;
  if (res?.red) textosPortada = <Aviso>{textos.errorRed}</Aviso>;
  else if (res && res.status !== 200) textosPortada = <Aviso>{textoDeError(res)}</Aviso>;
  else if (!res) textosPortada = <p role="status" className="m-0 text-[17px] text-secundario">{textos.cargando}</p>;
  else textosPortada = <Textos datos={res.datos} />;

  return (
    <>
      <h1 className="m-0 mb-8 text-[28px] font-normal text-texto">{t.titulo}</h1>
      {textosPortada}
      <section className="mt-10 border-t border-filete pt-6">
        <h2 className="m-0 mb-5 text-[21px] font-normal text-texto">{t.lugares}</h2>
        <Lugares />
      </section>
    </>
  );
}
