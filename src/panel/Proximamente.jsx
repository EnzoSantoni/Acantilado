import { textos } from "./textos";

// Sección del menú que todavía no existe (se arman en los pasos siguientes).
export default function Proximamente({ titulo }) {
  return (
    <>
      <h1 className="m-0 mb-4 text-[28px] font-normal text-texto">{titulo}</h1>
      <p className="m-0 text-[19px] leading-[1.7] text-parrafo">{textos.proximamente}</p>
    </>
  );
}
