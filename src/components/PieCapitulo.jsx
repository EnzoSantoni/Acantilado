import { Link } from "react-router";
import FinEntrega from "./FinEntrega";
import Colofon from "./Colofon";
import { textos } from "../data/textos";

const t = textos.entrega;

// Pie de un capítulo: link al siguiente o, en el último, fin de la entrega y colofón.
export default function PieCapitulo({ entrega, siguiente, romano }) {
  if (siguiente) {
    return (
      <div className="mt-24 border-t border-filete pt-[72px] text-center">
        <p className="m-0 pb-24 text-[17px]">
          <Link
            to={`/entrega/${entrega.numero}/capitulo/${siguiente.numero}`}
            className="inline-flex min-h-11 items-center text-acento no-underline hover:text-acento-hover"
          >
            {t.continua} {siguiente.numero} →
          </Link>
        </p>
      </div>
    );
  }
  return (
    <div className="mt-24">
      <FinEntrega romano={romano} cierre={entrega.cierre} />
      <Colofon texto={entrega.colofon} />
    </div>
  );
}
