import { useEffect } from "react";
import { Navigate, useParams } from "react-router";
import { getEntrega } from "../contenido/index.js";
import BarraSuperior from "../components/BarraSuperior";
import Portadilla from "../components/Portadilla";
import IndiceCapitulos from "../components/IndiceCapitulos";
import Capitulo from "../components/Capitulo";
import PieCapitulo from "../components/PieCapitulo";
import { aRomano } from "../utils/romanos";
import { textos } from "../data/textos";

function Entrega() {
  const { n } = useParams();
  const entrega = getEntrega(n);
  const romano = entrega ? aRomano(entrega.numero) : "";

  useEffect(() => {
    if (!entrega) return;
    const anterior = document.title;
    document.title = `${textos.entrega.rotulo} ${romano} · Acantilado`;
    return () => {
      document.title = anterior;
    };
  }, [entrega, romano]);

  if (!entrega) return <Navigate to="/" replace />;

  const primero = entrega.capitulos[0];

  return (
    <>
      <BarraSuperior romano={romano} />
      <main className="px-6 pt-[72px]">
        <div className="mx-auto max-w-[620px]">
          <Portadilla
            romano={romano}
            titulo={entrega.titulo}
            fecha={entrega.fecha}
          />
          <IndiceCapitulos entrega={entrega.numero} capitulos={entrega.capitulos} />
          <div className="mt-[72px]">
            <Capitulo {...primero} nivel="h2" id="cap1" />
            <PieCapitulo
              entrega={entrega}
              siguiente={entrega.capitulos[1] ?? null}
              romano={romano}
            />
          </div>
        </div>
      </main>
    </>
  );
}

export default Entrega;
