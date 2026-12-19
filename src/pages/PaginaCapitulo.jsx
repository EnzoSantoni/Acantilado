import { useEffect, useRef } from "react";
import { Navigate, useParams } from "react-router";
import { getCapitulo, getEntrega } from "../contenido/index.js";
import useCarga from "../hooks/useCarga";
import EstadoCarga from "../components/EstadoCarga";
import BarraSuperior from "../components/BarraSuperior";
import Capitulo from "../components/Capitulo";
import BotonLike from "../components/BotonLike";
import Comentarios from "../components/Comentarios";
import { useLecturaCapitulo } from "../estadisticas/useEstadisticas";
import PieCapitulo from "../components/PieCapitulo";
import { aRomano } from "../utils/romanos";
import { textos } from "../data/textos";

const t = textos.entrega;

// Devuelve { redirigir } si hay que irse a otra ruta, o { entrega, capitulo, siguiente }.
async function cargarCapitulo(n, c) {
  const entrega = await getEntrega(n);
  if (!entrega) return { redirigir: "/" };
  const i = entrega.capitulos.findIndex((x) => String(x.numero) === String(c));
  // Si c no es un capítulo de la entrega, vuelve a la entrega; el primero vive en la entrega.
  if (i === -1 || i === 0) return { redirigir: `/entrega/${n}` };
  const datos = await getCapitulo(n, c);
  if (!datos) return { redirigir: `/entrega/${n}` };
  return {
    entrega,
    capitulo: datos.capitulo,
    siguiente: datos.siguiente,
    esUltimo: datos.esUltimo,
    comentarios: datos.comentarios,
  };
}

function PaginaCapitulo() {
  const { n, c } = useParams();
  const { estado, datos, reintentar } = useCarga(`capitulo/${n}/${c}`, () => cargarCapitulo(n, c));
  const entrega = datos?.entrega;
  const capitulo = datos?.capitulo;
  const romano = entrega ? aRomano(entrega.numero) : "";
  const numeroCapitulo = capitulo?.numero;
  const articulo = useRef(null);
  useLecturaCapitulo(capitulo?.id, articulo);

  useEffect(() => {
    if (!entrega) return;
    const anterior = document.title;
    document.title = `${t.capitulo} ${numeroCapitulo} · ${t.rotulo} ${romano} · Acantilado`;
    return () => {
      document.title = anterior;
    };
  }, [entrega, numeroCapitulo, romano]);

  if (estado !== "listo") {
    return (
      <main className="px-6 pt-[72px]">
        <div className="mx-auto max-w-[620px]">
          <EstadoCarga estado={estado} reintentar={reintentar} />
        </div>
      </main>
    );
  }
  if (datos.redirigir) return <Navigate to={datos.redirigir} replace />;

  return (
    <>
      <BarraSuperior romano={romano} />
      <main className="px-6 pt-[72px]">
        <div className="mx-auto max-w-[620px]">
          <Capitulo {...capitulo} articuloRef={articulo} />
          <BotonLike capitulo={capitulo.id} />
          <Comentarios capitulo={capitulo.id} comentarios={datos.comentarios} />
          <PieCapitulo
            entrega={entrega}
            siguiente={datos.siguiente}
            esUltimo={datos.esUltimo}
            romano={romano}
          />
        </div>
      </main>
    </>
  );
}

export default PaginaCapitulo;
