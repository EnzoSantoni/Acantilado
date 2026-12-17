import { useEffect } from "react";
import { useLocation } from "react-router";
import { textos } from "../data/textos";
import Encabezado from "../components/Encabezado";
import Concepto from "../components/Concepto";
import IndiceEntregas from "../components/IndiceEntregas";
import CajaInstagram from "../components/CajaInstagram";
import Lugares from "../components/Lugares";
import Pie from "../components/Pie";

function Portada() {
  useEffect(() => {
    document.title = textos.tituloPestana;
  }, []);

  // Al llegar con un hash (p. ej. /#calle desde una entrega), baja a esa sección.
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-14 px-6 pt-[72px] pb-24">
      <Encabezado />
      <Concepto />
      <IndiceEntregas />
      <CajaInstagram />
      <Lugares />
      <Pie />
    </main>
  );
}

export default Portada
