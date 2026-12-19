import Filete from "./Filete";
import Versalitas from "./Versalitas";
import { textos } from "../data/textos";

// Línea superior, título (único h1), autora, filete y frase.
export default function Encabezado({ lineaSuperior, frase }) {
  return (
    <header className="text-center">
      <Versalitas as="p" className="m-0">
        {lineaSuperior}
      </Versalitas>
      <h1 className="m-0 mt-5 text-[clamp(56px,16vw,92px)] font-medium leading-[0.95] tracking-[0.01em] text-texto">
        Acantilado
      </h1>
      <p className="m-0 mt-5 text-[21px] italic text-autora">
        {textos.autora}
      </p>
      <Filete className="my-8" />
      <p className="m-0 text-[24px] leading-[1.5] text-texto">{frase}</p>
    </header>
  );
}
