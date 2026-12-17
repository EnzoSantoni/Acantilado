import Markdown from "react-markdown";
import { textos } from "../data/textos";

function Parrafo({ children }) {
  return <p className="m-0 text-[19px] leading-[1.7] text-parrafo">{children}</p>;
}

// Los dos párrafos del concepto. El Markdown no admite HTML crudo
// (react-markdown lo ignora por defecto).
export default function Concepto() {
  return (
    <section>
      <div className="flex flex-col gap-[18px]">
        {textos.concepto.map((t) => (
          <Markdown key={t} components={{ p: Parrafo }}>
            {t}
          </Markdown>
        ))}
      </div>
    </section>
  );
}
