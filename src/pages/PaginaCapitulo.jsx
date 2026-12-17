import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router";
import { getCapitulo, getEntrega } from "../contenido/index.js";
import BarraSuperior from "../components/BarraSuperior";
import Capitulo from "../components/Capitulo";
import FinEntrega from "../components/FinEntrega";
import Colofon from "../components/Colofon";
import { aRomano } from "../utils/romanos";
import { textos } from "../data/textos";

const t = textos.entrega;

function PaginaCapitulo() {
  const { n, c } = useParams();
  const datos = getCapitulo(n, c);
  const entrega = datos?.entrega;
  const capitulo = datos?.capitulo;
  const romano = entrega ? aRomano(entrega.numero) : "";
  const numeroCapitulo = capitulo?.numero;

  useEffect(() => {
    if (!entrega) return;
    const anterior = document.title;
    document.title = `${t.capitulo} ${numeroCapitulo} · ${t.rotulo} ${romano} · Acantilado`;
    return () => {
      document.title = anterior;
    };
  }, [entrega, numeroCapitulo, romano]);

  if (!datos) {
    return getEntrega(n) ? (
      <Navigate to={`/entrega/${n}`} replace />
    ) : (
      <Navigate to="/" replace />
    );
  }

  const { siguiente } = datos;

  return (
    <>
      <BarraSuperior romano={romano} />
      <main className="px-6 pt-[72px]">
        <div className="mx-auto max-w-[620px]">
          <Capitulo {...capitulo} />
          {siguiente ? (
            <div className="mt-[72px] border-t border-filete pt-[72px] text-center">
              <p className="m-0 pb-24 text-[17px]">
                <Link
                  to={`/entrega/${entrega.numero}/capitulo/${siguiente.numero}`}
                  className="inline-flex min-h-11 items-center text-acento no-underline hover:text-acento-hover"
                >
                  {t.continua} {siguiente.numero} →
                </Link>
              </p>
            </div>
          ) : (
            <div className="mt-[72px]">
              <FinEntrega romano={romano} cierre={entrega.cierre} />
              <Colofon texto={entrega.colofon} />
            </div>
          )}
        </div>
      </main>
    </>
  );
}

export default PaginaCapitulo;
