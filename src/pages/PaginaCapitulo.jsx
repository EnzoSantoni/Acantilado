import { useEffect } from "react";
import { Navigate, useParams } from "react-router";
import { getCapitulo, getEntrega } from "../contenido/index.js";
import BarraSuperior from "../components/BarraSuperior";
import Capitulo from "../components/Capitulo";
import PieCapitulo from "../components/PieCapitulo";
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
  // El primer capítulo vive en la página de la entrega.
  const esPrimero = entrega ? entrega.capitulos[0].numero === numeroCapitulo : false;

  useEffect(() => {
    if (!entrega || esPrimero) return;
    const anterior = document.title;
    document.title = `${t.capitulo} ${numeroCapitulo} · ${t.rotulo} ${romano} · Acantilado`;
    return () => {
      document.title = anterior;
    };
  }, [entrega, esPrimero, numeroCapitulo, romano]);

  if (!datos) {
    return getEntrega(n) ? (
      <Navigate to={`/entrega/${n}`} replace />
    ) : (
      <Navigate to="/" replace />
    );
  }

  if (esPrimero) return <Navigate to={`/entrega/${entrega.numero}`} replace />;

  return (
    <>
      <BarraSuperior romano={romano} />
      <main className="px-6 pt-[72px]">
        <div className="mx-auto max-w-[620px]">
          <Capitulo {...capitulo} />
          <PieCapitulo
            entrega={entrega}
            siguiente={datos.siguiente}
            romano={romano}
          />
        </div>
      </main>
    </>
  );
}

export default PaginaCapitulo;
