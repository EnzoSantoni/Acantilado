import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import SeparadorEscena from "./SeparadorEscena";

const plugins = [remarkBreaks];
const componentes = { hr: SeparadorEscena };

// Apertura (número como encabezado, título si tiene) y texto del capítulo.
// `nivel` es h1 en su propia página y h2 cuando va dentro de la página de la entrega.
export default function Capitulo({ numero, titulo, texto, nivel = "h1", id, articuloRef }) {
  const Encabezado = nivel;
  return (
    <article ref={articuloRef} id={id} className={id ? "scroll-mt-24" : undefined}>
      <Encabezado className="m-0 text-center text-[44px] font-normal leading-none text-acento">
        {numero}
      </Encabezado>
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
    </article>
  );
}
