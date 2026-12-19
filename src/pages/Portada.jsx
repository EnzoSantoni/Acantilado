import { useEffect } from "react";
import { useLocation } from "react-router";
import { textos } from "../data/textos";
import { getPortada } from "../contenido";
import useCarga from "../hooks/useCarga";
import EstadoCarga from "../components/EstadoCarga";
import Encabezado from "../components/Encabezado";
import Concepto from "../components/Concepto";
import IndiceEntregas from "../components/IndiceEntregas";
import LoQueDicenLosLectores from "../components/LoQueDicenLosLectores";
import CajaInstagram from "../components/CajaInstagram";
import Lugares from "../components/Lugares";
import Pie from "../components/Pie";
import { useVisitaPortada } from "../estadisticas/useEstadisticas";

function Portada() {
  const { estado, datos, reintentar } = useCarga("portada", getPortada);
  useVisitaPortada();

  useEffect(() => {
    document.title = textos.tituloPestana;
  }, []);

  // Al llegar con un hash (p. ej. /#calle desde una entrega), baja a esa sección
  // una vez que la portada cargó.
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash || estado !== "listo") return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, estado]);

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-14 px-6 pt-[72px] pb-24">
      {estado !== "listo" ? (
        <EstadoCarga estado={estado} reintentar={reintentar} />
      ) : (
        <>
          <Encabezado lineaSuperior={datos.textos.lineaSuperior} frase={datos.textos.frase} />
          <Concepto parrafos={datos.textos.concepto} />
          <IndiceEntregas entregas={datos.entregas} />
          <LoQueDicenLosLectores destacados={datos.destacados} />
          <CajaInstagram
            titulo={datos.textos.instagramCaja.titulo}
            parrafo={datos.textos.instagramCaja.parrafo}
          />
          <Lugares
            intro={datos.textos.lugaresIntro}
            cierre={datos.textos.lugaresCierre}
            lugares={datos.lugares}
          />
          <Pie texto={datos.textos.pie} />
        </>
      )}
    </main>
  );
}

export default Portada
