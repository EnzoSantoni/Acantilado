import { useId } from "react";
import Versalitas from "../components/Versalitas";

// Campo de formulario (docs/diseno.md): borde 1px filete, fondo, 18px, 44px de alto,
// etiqueta visible arriba en versalitas, foco con borde acento.
export function Campo({ etiqueta, ayuda, ...resto }) {
  const id = useId();
  return (
    <div className="mb-5">
      <Versalitas as="label" htmlFor={id} className="mb-2 block">
        {etiqueta}
      </Versalitas>
      <input
        id={id}
        aria-describedby={ayuda ? `${id}-ayuda` : undefined}
        className="box-border block min-h-11 w-full rounded-none border border-filete bg-fondo px-3 font-[inherit] text-[18px] text-texto focus:border-acento focus:outline-none"
        {...resto}
      />
      {ayuda && (
        <p id={`${id}-ayuda`} className="m-0 mt-1 text-[15px] text-secundario">
          {ayuda}
        </p>
      )}
    </div>
  );
}

export function Area({ etiqueta, ayuda, ...resto }) {
  const id = useId();
  return (
    <div className="mb-5">
      <Versalitas as="label" htmlFor={id} className="mb-2 block">
        {etiqueta}
      </Versalitas>
      <textarea
        id={id}
        rows={4}
        aria-describedby={ayuda ? `${id}-ayuda` : undefined}
        className="box-border block min-h-11 w-full rounded-none border border-filete bg-fondo px-3 py-2 font-[inherit] text-[18px] leading-[1.5] text-texto focus:border-acento focus:outline-none"
        {...resto}
      />
      {ayuda && (
        <p id={`${id}-ayuda`} className="m-0 mt-1 text-[15px] text-secundario">
          {ayuda}
        </p>
      )}
    </div>
  );
}

export function Selector({ etiqueta, children, ...resto }) {
  const id = useId();
  return (
    <div className="mb-5">
      <Versalitas as="label" htmlFor={id} className="mb-2 block">
        {etiqueta}
      </Versalitas>
      <select
        id={id}
        className="box-border block min-h-11 w-full rounded-none border border-filete bg-fondo px-3 font-[inherit] text-[18px] text-texto focus:border-acento focus:outline-none"
        {...resto}
      >
        {children}
      </select>
    </div>
  );
}

export function Boton({ className = "", ...resto }) {
  return (
    <button
      type="submit"
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-none border border-acento bg-transparent px-5 font-[inherit] text-[17px] text-acento hover:border-acento-hover hover:text-acento-hover disabled:cursor-default disabled:opacity-60 ${className}`.trim()}
      {...resto}
    />
  );
}

export function Aviso({ tipo = "error", children }) {
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={`m-0 mb-5 text-[17px] leading-[1.6] ${tipo === "error" ? "text-acento-hover" : "text-parrafo"}`}
    >
      {children}
    </p>
  );
}
