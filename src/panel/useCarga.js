import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { pedir } from "./api";
import { textos } from "./textos";

// Texto en español para una respuesta de error de la API del panel.
export function textoDeError(r) {
  if (r.status === 403) return textos.noPermitido;
  if (r.status === 413) return textos.demasiadoGrande;
  if ([400, 404, 409].includes(r.status) && r.datos?.error) return r.datos.error;
  return textos.errorGeneral;
}

// Pide `ruta` (GET). Sin sesión (401) vuelve al formulario de entrada. Con `recargar()` vuelve a pedir
// sin soltar los datos que ya tenía.
export function useCarga(ruta) {
  const { setSesion } = useOutletContext();
  const [version, setVersion] = useState(0);
  const [res, setRes] = useState(null);
  const clave = `${ruta}#${version}`;

  useEffect(() => {
    let vigente = true;
    pedir("GET", ruta).then(
      (r) => {
        if (!vigente) return;
        if (r.status === 401) setSesion(null);
        else setRes({ clave, ruta, ...r });
      },
      () => vigente && setRes({ clave, ruta, red: true }),
    );
    return () => {
      vigente = false;
    };
  }, [ruta, clave, setSesion]);

  const delaRuta = res && res.ruta === ruta ? res : null;
  return { res: delaRuta, cargando: !res || res.clave !== clave, recargar: () => setVersion((v) => v + 1) };
}
