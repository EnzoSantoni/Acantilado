// Enganche de la lógica de estadísticas con React.
import { useEffect } from "react";
import { crearSeguimiento } from "./seguimiento.js";
import { crearMarcas } from "./marcas.js";
import { enviarAviso } from "./red.js";

function nuevoSeguimiento(destino, esCapitulo) {
  return crearSeguimiento({
    destino,
    esCapitulo,
    marcas: crearMarcas(),
    avisar: enviarAviso,
    visible: () => document.visibilityState === "visible",
  });
}

// Visita a la portada.
export function useVisitaPortada() {
  useEffect(() => {
    const seguimiento = nuevoSeguimiento("portada", false);
    return () => seguimiento.detener();
  }, []);
}

// Visita, lectura y avance de un capítulo. Empieza a contar cuando la apertura del capítulo
// (el borde de arriba de su <article>) entra en la pantalla.
export function useLecturaCapitulo(capitulo, articuloRef) {
  useEffect(() => {
    const articulo = articuloRef.current;
    if (!articulo) return;
    let seguimiento = null;

    function medir() {
      const caja = articulo.getBoundingClientRect();
      const alto = window.innerHeight;
      if (!seguimiento) {
        if (caja.top >= alto) return;
        seguimiento = nuevoSeguimiento(capitulo, true);
      }
      if (caja.height <= 0) return;
      const p = Math.round(((alto - caja.top) / caja.height) * 100);
      seguimiento.avance(Math.min(100, Math.max(0, p)));
    }

    medir();
    window.addEventListener("scroll", medir, { passive: true });
    window.addEventListener("resize", medir);
    return () => {
      window.removeEventListener("scroll", medir);
      window.removeEventListener("resize", medir);
      seguimiento?.detener();
    };
  }, [capitulo, articuloRef]);
}
