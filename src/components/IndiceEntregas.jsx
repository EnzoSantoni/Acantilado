import { Link } from "react-router";
import Filete from "./Filete";
import Versalitas from "./Versalitas";
import { getEntregas } from "../contenido";
import { aRomano } from "../utils/romanos";
import { textos } from "../data/textos";

// Contenido de una fila: romano | título y subtítulo | fecha o mes.
function Fila({ romano, titulo, subtitulo, derecha, publicada }) {
  const colorRomano = publicada ? "text-acento" : "text-secundario";
  const colorTitulo = publicada ? "text-texto" : "text-secundario";
  return (
    <div className="flex items-baseline gap-3 py-[22px]">
      <span className={`w-14 shrink-0 text-[32px] leading-none ${colorRomano}`}>
        {romano}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[21px] leading-tight ${colorTitulo}`}>
          {titulo}
        </span>
        <span className="mt-1 block text-[16px] text-secundario">{subtitulo}</span>
      </span>
      <span className="shrink-0 text-right text-[16px] text-secundario">
        {derecha}
      </span>
    </div>
  );
}

// Índice de entregas. Todo sale de getEntregas(): si cambia el estado, cambia la fila.
export default function IndiceEntregas() {
  const entregas = getEntregas();
  return (
    <section aria-labelledby="titulo-entregas">
      <Versalitas as="h2" id="titulo-entregas" className="m-0 mb-5 block font-semibold">
        {textos.entregasTitulo}
      </Versalitas>
      <ol className="m-0 list-none p-0">
        {entregas.map((e, i) => {
          const publicada = e.estado === "publicada";
          const romano = aRomano(e.numero);
          return (
            <li key={e.numero}>
              <Filete />
              {publicada ? (
                <Link to={`/entrega/${e.numero}`} className="block min-h-11 no-underline">
                  <Fila
                    publicada
                    romano={romano}
                    titulo={e.titulo ?? e.rango}
                    subtitulo={`${e.rango} · ${e.lectura}`}
                    derecha={e.fechaCorta}
                  />
                </Link>
              ) : (
                <Fila
                  romano={romano}
                  titulo={e.titulo ?? e.rango}
                  subtitulo={
                    e.estado === "sin-escribir"
                      ? textos.entregaSinEscribir
                      : textos.entregaProxima
                  }
                  derecha={e.mesPrevisto}
                />
              )}
              {i === entregas.length - 1 && <Filete />}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
