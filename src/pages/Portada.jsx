import Encabezado from "../components/Encabezado";
import Concepto from "../components/Concepto";

// Las partes 2 y 3 (índice de entregas; caja de Instagram, lugares y pie)
// se suman como nuevas secciones dentro del contenedor.
function Portada() {
  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-14 px-6 pt-[72px] pb-24">
      <Encabezado />
      <Concepto />
    </main>
  );
}

export default Portada
