import { Link } from "react-router";
import Filete from "./Filete";
import Versalitas from "./Versalitas";
import { textos } from "../data/textos";

const MAX = 6;

// Comentarios que Abril marcó como destacados. Texto plano, nunca HTML. Sin destacados, no se muestra.
export default function LoQueDicenLosLectores({ destacados = [] }) {
  const lista = destacados.slice(0, MAX);
  if (lista.length === 0) return null;
  return (
    <section aria-labelledby="titulo-lectores">
      <Versalitas as="h2" id="titulo-lectores" className="m-0 mb-5 block font-semibold">
        {textos.lectoresTitulo}
      </Versalitas>
      <ul className="m-0 list-none p-0">
        {lista.map((d, i) => (
          <li key={`${d.capitulo.entrega}-${d.capitulo.numero}-${i}`}>
            <Filete />
            <div className="py-[22px]">
              <p className="m-0 whitespace-pre-line text-[19px] italic leading-[1.7] text-parrafo [overflow-wrap:anywhere]">
                {d.texto}
              </p>
              <p className="m-0 mt-2">
                <Versalitas className="tracking-[0.22em]">{d.nombre}</Versalitas>
                <span className="text-secundario"> · </span>
                <Link
                  to={
                    d.capitulo.primero === true
                      ? `/entrega/${d.capitulo.entrega}#cap1`
                      : `/entrega/${d.capitulo.entrega}/capitulo/${d.capitulo.numero}`
                  }
                  className="text-[16px] text-acento"
                >
                  {textos.entrega.capitulo} {d.capitulo.numero}
                </Link>
              </p>
            </div>
            {i === lista.length - 1 && <Filete />}
          </li>
        ))}
      </ul>
    </section>
  );
}
