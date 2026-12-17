import { Link } from "react-router";
import { textos } from "../data/textos";

// Colofón: al final de todo, con link a la sección "Dónde salió a la calle" de la portada.
export default function Colofon({ texto }) {
  return (
    <footer className="flex flex-col items-center gap-2.5 border-t border-filete pb-24 pt-10 text-center">
      <p className="m-0 text-[16px] leading-[1.75] text-secundario">{texto}</p>
      <Link
        to="/#calle"
        className="inline-flex min-h-11 items-center text-[16px] text-acento no-underline hover:text-acento-hover"
      >
        {textos.entrega.verNoches}
      </Link>
    </footer>
  );
}
