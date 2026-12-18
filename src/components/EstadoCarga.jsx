import { textos } from "../data/textos";

const t = textos.carga;

// Estado de carga y de error de una página, sin decoración. Va dentro de un <main>.
export default function EstadoCarga({ estado, reintentar }) {
  if (estado === "error") {
    return (
      <div role="alert" className="py-24 text-center">
        <p className="m-0 text-[19px] leading-[1.7] text-parrafo">{t.error}</p>
        <button
          type="button"
          onClick={reintentar}
          className="mt-3 inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 font-[inherit] text-[17px] text-acento hover:text-acento-hover"
        >
          {t.reintentar}
        </button>
      </div>
    );
  }
  return (
    <p role="status" className="m-0 py-24 text-center text-[17px] text-secundario">
      {t.cargando}
    </p>
  );
}
