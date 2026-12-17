import Markdown from "react-markdown";
import Filete from "./Filete";
import { textos } from "../data/textos";

function Parrafo({ children }) {
  return <p className="m-0 text-[19px] leading-[1.7] text-parrafo">{children}</p>;
}

// Filete, frase y los dos párrafos del concepto. El Markdown no admite HTML crudo
// (react-markdown lo ignora por defecto).
export default function Concepto() {
  return (
    <section>
      <Filete />
      <p className="m-0 mt-8 text-[24px] leading-[1.5] text-texto">
        {textos.frase}
      </p>
      <div className="mt-6 flex flex-col gap-[18px]">
        {textos.concepto.map((t) => (
          <Markdown key={t} components={{ p: Parrafo }}>
            {t}
          </Markdown>
        ))}
      </div>
    </section>
  );
}
