import Versalitas from "./Versalitas";
import { textos } from "../data/textos";

const t = textos.entrega;

export default function IndiceCapitulos({ capitulos }) {
  return (
    <nav aria-labelledby="titulo-indice" className="border-y border-filete py-6">
      <Versalitas
        as="p"
        id="titulo-indice"
        espaciado="medio"
        className="m-0 mb-1 block"
      >
        {t.indiceTitulo}
      </Versalitas>
      <ul className="m-0 list-none p-0">
        {capitulos.map((c) => (
          <li key={c.numero}>
            <a
              href={`#cap${c.numero}`}
              className="flex min-h-11 items-center gap-4 text-[19px] text-texto no-underline hover:text-acento-hover"
            >
              <span className="w-[100px] shrink-0 text-acento">
                {t.capitulo} {c.numero}
              </span>
              {c.titulo && <span>{c.titulo}</span>}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
