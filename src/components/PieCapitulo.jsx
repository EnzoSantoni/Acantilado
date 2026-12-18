import { Link } from "react-router";
import FinEntrega from "./FinEntrega";
import Colofon from "./Colofon";
import { textos } from "../data/textos";

const t = textos.entrega;

// Pie de un capítulo: link al siguiente si se puede leer; si no, una línea en gris sin link.
// El fin de la entrega y el colofón van solo en el último capítulo de la entrega.
export default function PieCapitulo({ entrega, siguiente, esUltimo, romano }) {
  if (esUltimo || !siguiente) {
    return (
      <div className="mt-24">
        <FinEntrega romano={romano} cierre={entrega.cierre} />
        <Colofon texto={entrega.colofon} />
      </div>
    );
  }
  const legible = siguiente.estado === "publicado";
  return (
    <div className="mt-24 border-t border-filete pt-[72px] text-center">
      <p className="m-0 pb-24 text-[17px]">
        {legible ? (
          <Link
            to={`/entrega/${entrega.numero}/capitulo/${siguiente.numero}`}
            className="inline-flex min-h-11 items-center text-acento no-underline hover:text-acento-hover"
          >
            {t.continua} {siguiente.numero} →
          </Link>
        ) : (
          <span className="text-secundario">
            {t.elCapitulo} {siguiente.numero}{" "}
            {siguiente.estado === "programado" && siguiente.saleEl
              ? `${t.saleElMin} ${siguiente.saleEl}`
              : t.sinPublicar}
          </span>
        )}
      </p>
    </div>
  );
}
