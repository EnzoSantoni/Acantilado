import Markdown from "react-markdown";
import Filete from "./Filete";
import Versalitas from "./Versalitas";
import { getLugares } from "../contenido";
import { textos } from "../data/textos";

function Intro({ children }) {
  return <p className="m-0 mb-5 text-[19px] leading-[1.7] text-parrafo">{children}</p>;
}

// "Dónde salió a la calle": filas sin romano. Si no hay detalle, va solo el lugar.
export default function Lugares() {
  const lugares = getLugares();
  return (
    <section id="calle" aria-labelledby="titulo-calle">
      <Versalitas as="h2" id="titulo-calle" className="m-0 mb-3 block font-semibold">
        {textos.lugaresTitulo}
      </Versalitas>
      <Markdown components={{ p: Intro }}>{textos.lugaresIntro}</Markdown>
      <ul className="m-0 list-none p-0">
        {lugares.map((l, i) => (
          <li key={l.lugar}>
            <Filete />
            <div className="flex items-baseline gap-3 py-5">
              <span className="min-w-0 flex-1">
                <span className="block text-[20px] leading-tight text-texto">{l.lugar}</span>
                {l.detalle && (
                  <span className="mt-1 block text-[16px] text-secundario">{l.detalle}</span>
                )}
              </span>
              <span className="shrink-0 text-right text-[16px] text-secundario">{l.fecha}</span>
            </div>
            {i === lugares.length - 1 && <Filete />}
          </li>
        ))}
      </ul>
      <p className="m-0 mt-5 text-[19px] leading-[1.7] text-parrafo">{textos.lugaresCierre}</p>
    </section>
  );
}
