import { useEffect, useRef } from "react";
import { Navigate, useParams } from "react-router";
import { getCapitulo, getEntrega } from "../contenido/index.js";
import useCarga from "../hooks/useCarga";
import EstadoCarga from "../components/EstadoCarga";
import BarraSuperior from "../components/BarraSuperior";
import Portadilla from "../components/Portadilla";
import IndiceCapitulos from "../components/IndiceCapitulos";
import Capitulo from "../components/Capitulo";
import BotonLike from "../components/BotonLike";
import Comentarios from "../components/Comentarios";
import { useLecturaCapitulo } from "../estadisticas/useEstadisticas";
import PieCapitulo from "../components/PieCapitulo";
import { aRomano } from "../utils/romanos";
import { textos } from "../data/textos";

// La entrega y el texto de su primer capítulo (que vive en esta misma página).
async function cargarEntrega(n) {
  const entrega = await getEntrega(n);
  if (!entrega) return { entrega: null };
  const primero = entrega.capitulos[0];
  const datos = primero?.estado === "publicado" ? await getCapitulo(n, primero.numero) : null;
  return {
    entrega,
    primero: datos?.capitulo ?? null,
    esUltimo: datos?.esUltimo ?? false,
    siguiente: datos?.siguiente ?? null,
    comentarios: datos?.comentarios ?? [],
  };
}

function Entrega() {
  const { n } = useParams();
  const { estado, datos, reintentar } = useCarga(`entrega/${n}`, () => cargarEntrega(n));
  const entrega = datos?.entrega;
  const romano = entrega ? aRomano(entrega.numero) : "";
  const articulo = useRef(null);
  useLecturaCapitulo(datos?.primero?.id, articulo);

  useEffect(() => {
    if (!entrega) return;
    const anterior = document.title;
    document.title = `${textos.entrega.rotulo} ${romano} · Acantilado`;
    return () => {
      document.title = anterior;
    };
  }, [entrega, romano]);

  if (estado !== "listo") {
    return (
      <main className="px-6 pt-[72px]">
        <div className="mx-auto max-w-[620px]">
          <EstadoCarga estado={estado} reintentar={reintentar} />
        </div>
      </main>
    );
  }
  if (!entrega) return <Navigate to="/" replace />;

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
          {datos.primero && (
            <div className="mt-[72px]">
              <Capitulo {...datos.primero} nivel="h2" id="cap1" articuloRef={articulo} />
              <BotonLike capitulo={datos.primero.id} />
              <Comentarios capitulo={datos.primero.id} comentarios={datos.comentarios} />
              <PieCapitulo
                entrega={entrega}
                siguiente={datos.siguiente}
                esUltimo={datos.esUltimo}
                romano={romano}
              />
            </div>
          )}
        </div>
      </main>
    </>
  );
}

export default Entrega;
