import { useState } from "react";
import { enviarLike, estaMarcado, guardarLike } from "../estadisticas";
import { textos } from "../data/textos";

// Corazón de línea al final del capítulo. Marca y desmarca; nunca muestra un número.
export default function BotonLike({ capitulo }) {
  const [marcado, setMarcado] = useState(() => estaMarcado(capitulo));
  const [enviando, setEnviando] = useState(false);

  async function alCambiar() {
    if (enviando) return;
    const nuevo = !marcado;
    setMarcado(nuevo);
    setEnviando(true);
    const bien = await enviarLike(capitulo, nuevo);
    if (bien) guardarLike(capitulo, nuevo);
    else setMarcado(!nuevo); // falló: vuelve al estado anterior, sin avisar
    setEnviando(false);
  }

  return (
    <div className="mt-12 flex justify-center">
      <button
        type="button"
        onClick={alCambiar}
        aria-pressed={marcado}
        aria-label={textos.like.etiqueta}
        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-none border-0 bg-transparent p-0 text-acento"
      >
        <svg
          viewBox="0 0 24 24"
          width="28"
          height="28"
          aria-hidden="true"
          fill={marcado ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        >
          <path d="M12 20.5C5 15.2 3 12.3 3 9.1 3 6.4 5 4.5 7.5 4.5c1.9 0 3.6 1.1 4.5 2.8.9-1.7 2.6-2.8 4.5-2.8C19 4.5 21 6.4 21 9.1c0 3.2-2 6.1-9 11.4z" />
        </svg>
      </button>
    </div>
  );
}
