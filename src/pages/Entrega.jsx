import { useEffect } from "react";
import { Navigate, useParams } from "react-router";
import { getEntrega } from "../contenido/index.js";
import BarraSuperior from "../components/BarraSuperior";
import Portadilla from "../components/Portadilla";
import IndiceCapitulos from "../components/IndiceCapitulos";
import Capitulo from "../components/Capitulo";
import FinEntrega from "../components/FinEntrega";
import Colofon from "../components/Colofon";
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

  return (
    <>
      <BarraSuperior romano={romano} />
      <main className="px-6 pb-0 pt-[72px]">
        <div className="mx-auto max-w-[620px]">
          <Portadilla
            romano={romano}
            titulo={entrega.titulo}
            fecha={entrega.fecha}
          />
          <IndiceCapitulos capitulos={entrega.capitulos} />
          {entrega.capitulos.map((c, i) => (
            <Capitulo key={c.numero} {...c} primero={i === 0} />
          ))}
          <FinEntrega romano={romano} cierre={entrega.cierre} />
          <Colofon texto={entrega.colofon} />
        </div>
      </main>
    </>
  );
}

export default Entrega;
