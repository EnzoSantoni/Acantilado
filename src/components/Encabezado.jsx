import Versalitas from "./Versalitas";
import { textos } from "../data/textos";

// Línea superior, título (único h1) y autora.
export default function Encabezado() {
  return (
    <header>
      <Versalitas as="p" className="m-0">
        {textos.lineaSuperior}
      </Versalitas>
      <h1 className="m-0 mt-4 text-[clamp(56px,16vw,92px)] font-medium leading-[0.95] tracking-[0.01em] text-texto">
        Acantilado
      </h1>
      <p className="m-0 mt-3 text-[21px] italic text-autora">
        {textos.autora}
      </p>
    </header>
  );
}
