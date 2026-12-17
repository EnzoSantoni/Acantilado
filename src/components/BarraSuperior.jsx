import { Link } from "react-router";
import Versalitas from "./Versalitas";
import { textos } from "../data/textos";

const t = textos.entrega;

export default function BarraSuperior({ romano }) {
  return (
    <div className="border-b border-filete px-6 py-[18px]">
      <div className="mx-auto flex max-w-[620px] items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center text-[16px] text-acento no-underline hover:text-acento-hover"
        >
          {t.volver}
        </Link>
        <Versalitas espaciado="medio">
          {t.rotulo} {romano}
        </Versalitas>
      </div>
    </div>
  );
}
