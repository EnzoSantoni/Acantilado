import { Link } from "react-router";
import BotonInstagram from "./BotonInstagram";
import { textos } from "../data/textos";

const t = textos.entrega;

// Fin de la entrega: rótulo, las dos líneas de cierre, botón de Instagram y vuelta al índice.
export default function FinEntrega({ romano, cierre }) {
  return (
    <section
      aria-label={`${t.finDe} ${romano}`}
      className="flex flex-col gap-5 border-t border-filete pb-14 pt-11"
    >
      <p className="m-0 text-[15px] uppercase tracking-[0.14em] text-secundario">
        {t.finDe} {romano}
      </p>
      <p className="m-0 text-[22px] leading-[1.6] text-texto">{cierre[0]}</p>
      <p className="m-0 text-[19px] leading-[1.7] text-parrafo">{cierre[1]}</p>
      <BotonInstagram className="self-start" />
      <Link
        to="/"
        className="mt-4 inline-flex min-h-11 items-center self-start text-[17px] text-acento no-underline hover:text-acento-hover"
      >
        {t.volverIndice}
      </Link>
    </section>
  );
}
