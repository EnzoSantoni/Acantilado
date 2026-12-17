import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import SeparadorEscena from "./SeparadorEscena";
import { textos } from "../data/textos";

const t = textos.entrega;
const plugins = [remarkBreaks];
const componentes = { hr: SeparadorEscena };

export default function Capitulo({ numero, titulo, texto, primero }) {
  return (
    <section
      id={`cap${numero}`}
      aria-label={`${t.capitulo} ${numero}`}
      className={`scroll-mt-6 pb-24 pt-[72px] ${primero ? "" : "border-t border-filete"}`}
    >
      <h2 className="m-0 text-center text-[44px] font-normal leading-none text-acento">
        {numero}
      </h2>
      {titulo && (
        <p className="m-0 mt-[14px] text-center text-[15px] uppercase tracking-[0.14em] text-secundario">
          {titulo}
        </p>
      )}
      <div className="mt-12 flex flex-col gap-[22px] text-[20px] leading-[1.75] text-lectura [&_p]:m-0">
        <ReactMarkdown remarkPlugins={plugins} components={componentes}>
          {texto}
        </ReactMarkdown>
      </div>
    </section>
  );
}
