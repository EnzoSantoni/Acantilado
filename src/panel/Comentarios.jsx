import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { aRomano } from "../utils/romanos";
import { pedir } from "./api";
import { Aviso, Boton } from "./componentes";
import { aArgentina, fechaLarga } from "./fechas";
import { textos } from "./textos";
import { textoDeError, useCarga } from "./useCarga";

const t = textos.comentarios;
const ESTADOS = ["pendiente", "aprobado", "rechazado"];

function Fila({ c, onCambiar, ocupado }) {
  const accion = (nombre, cambio) => (
    <Boton type="button" disabled={ocupado} onClick={() => onCambiar(c.id, cambio)}>
      {nombre}
    </Boton>
  );
  return (
    <li className="border-b border-filete py-5">
      <p className="m-0 text-[19px] text-texto">
        {c.nombre}
        {c.destacado && <span className="text-[16px] text-secundario"> · {t.destacado}</span>}
      </p>
      <p className="m-0 mb-2 text-[16px] text-secundario">
        {t.capitulo(aRomano(c.capitulo.entrega), c.capitulo.numero)} · {fechaLarga(aArgentina(c.creado))}
      </p>
      <p className="m-0 mb-4 whitespace-pre-line break-words text-[18px] leading-[1.6] text-parrafo">{c.texto}</p>
      <div className="flex flex-wrap gap-3">
        {c.estado !== "aprobado" && accion(t.aprobar, { estado: "aprobado" })}
        {c.estado !== "rechazado" && accion(t.rechazar, { estado: "rechazado" })}
        {c.estado === "aprobado" &&
          accion(c.destacado ? t.quitarDestacado : t.destacar, { destacado: !c.destacado })}
      </div>
    </li>
  );
}

export default function Comentarios() {
  const { setSesion, setPendientes } = useOutletContext();
  const [estado, setEstado] = useState("pendiente");
  const [ocupado, setOcupado] = useState(null);
  const [error, setError] = useState(null);
  const { res, cargando, recargar } = useCarga(`/api/panel/comentarios?estado=${estado}`);

  const pendientes = res?.pendientes;
  useEffect(() => {
    if (pendientes != null) setPendientes(pendientes);
  }, [pendientes, setPendientes]);

  async function cambiar(id, cambio) {
    setError(null);
    setOcupado(id);
    try {
      const r = await pedir("PUT", `/api/panel/comentarios/${id}`, cambio);
      if (r.status === 401) setSesion(null);
      else if (r.status === 200 || r.status === 204) recargar();
      else setError(textoDeError(r));
    } catch {
      setError(textos.errorRed);
    }
    setOcupado(null);
  }

  let cuerpo;
  if (res?.red) cuerpo = <Aviso>{textos.errorRed}</Aviso>;
  else if (res && res.status !== 200) cuerpo = <Aviso>{textoDeError(res)}</Aviso>;
  else if (!res) cuerpo = <p role="status" className="m-0 text-[17px] text-secundario">{textos.cargando}</p>;
  else if (res.datos.length === 0) cuerpo = <p className="m-0 text-[19px] text-parrafo">{t.vacio[estado]}</p>;
  else {
    cuerpo = (
      <ul className="m-0 list-none border-t border-filete p-0">
        {res.datos.map((c) => (
          <Fila key={c.id} c={c} onCambiar={cambiar} ocupado={ocupado === c.id} />
        ))}
      </ul>
    );
  }

  return (
    <>
      <h1 className="m-0 mb-6 text-[28px] font-normal text-texto" aria-busy={cargando}>
        {t.titulo}
      </h1>
      <div role="group" aria-label={t.pestanas} className="mb-6 flex flex-wrap gap-x-6">
        {ESTADOS.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={estado === e}
            onClick={() => {
              setError(null);
              setEstado(e);
            }}
            className={`inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 font-[inherit] text-[17px] hover:text-acento-hover ${
              estado === e ? "text-texto underline underline-offset-4" : "text-acento"
            }`}
          >
            {t[e]}
          </button>
        ))}
      </div>
      {error && <Aviso>{error}</Aviso>}
      {cuerpo}
    </>
  );
}
