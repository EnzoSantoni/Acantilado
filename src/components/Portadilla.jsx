import { textos } from "../data/textos";

const t = textos.entrega;

export default function Portadilla({ romano, titulo, fecha }) {
  return (
    <header className="flex flex-col gap-[14px] pb-[44px] text-center">
      <p className="m-0 text-[52px] leading-none text-acento">{romano}</p>
      <h1 className="m-0 text-[38px] font-medium leading-[1.2]">{titulo}</h1>
      <p className="m-0 text-[15px] uppercase tracking-[0.14em] text-secundario">
        {t.publicadaEl} {fecha}
      </p>
    </header>
  );
}
