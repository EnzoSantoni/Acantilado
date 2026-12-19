import { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import { aRomano } from "../utils/romanos";
import { pedir } from "./api";
import { Aviso, Boton, Campo } from "./componentes";
import { etiquetaEstado } from "./fechas";
import { textos } from "./textos";
import { textoDeError, useCarga } from "./useCarga";

const t = textos.entregas;

function Crear({ siguiente }) {
  const { setSesion } = useOutletContext();
  const navigate = useNavigate();
  const [numero, setNumero] = useState(String(siguiente));
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    const n = Number(numero);
    if (!/^\d+$/.test(numero.trim()) || n < 1) {
      setError(t.numeroInvalido);
      return;
    }
    setEnviando(true);
    try {
      const r = await pedir("POST", "/api/panel/entregas", { numero: n });
      if (r.status === 201) {
        navigate(`/panel/entregas/${r.datos.id}`);
        return;
      }
      if (r.status === 401) setSesion(null);
      else setError(textoDeError(r));
    } catch {
      setError(textos.errorRed);
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={enviar} noValidate className="mt-10 border-t border-filete pt-6">
      <h2 className="m-0 mb-5 text-[21px] font-normal text-texto">{t.crear}</h2>
      <Campo
        etiqueta={t.numero}
        type="number"
        inputMode="numeric"
        min={1}
        value={numero}
        onChange={(e) => setNumero(e.target.value)}
      />
      {error && <Aviso>{error}</Aviso>}
      <Boton disabled={enviando}>{enviando ? t.creando : t.crearBoton}</Boton>
    </form>
  );
}

export default function Entregas() {
  const { res, cargando } = useCarga("/api/panel/entregas");

  let cuerpo;
  if (res?.red) cuerpo = <Aviso>{textos.errorRed}</Aviso>;
  else if (res && res.status !== 200) cuerpo = <Aviso>{textoDeError(res)}</Aviso>;
  else if (!res) cuerpo = <p role="status" className="m-0 text-[17px] text-secundario">{textos.cargando}</p>;
  else {
    const lista = res.datos;
    const siguiente = lista.reduce((m, e) => Math.max(m, e.numero), 0) + 1;
    cuerpo = (
      <>
        {lista.length === 0 ? (
          <p className="m-0 text-[19px] text-parrafo">{t.vacia}</p>
        ) : (
          <ul className="m-0 list-none border-t border-filete p-0">
            {lista.map((e) => (
              <li key={e.id} className="border-b border-filete">
                <Link
                  to={`/panel/entregas/${e.id}`}
                  className="block min-h-11 py-4 text-texto no-underline hover:text-acento-hover"
                >
                  <span className="block text-[21px] leading-[1.3]">
                    {aRomano(e.numero)} · {e.titulo || t.sinTitulo}
                  </span>
                  <span className="block text-[16px] text-secundario">
                    {etiquetaEstado(e)} · {t.capitulosPublicados(e.capitulos.publicados, e.capitulos.total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Crear key={siguiente} siguiente={siguiente} />
      </>
    );
  }

  return (
    <>
      <h1 className="m-0 mb-6 text-[28px] font-normal text-texto" aria-busy={cargando}>
        {t.titulo}
      </h1>
      {cuerpo}
    </>
  );
}
