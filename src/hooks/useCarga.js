import { useEffect, useRef, useState } from "react";

// Carga asíncrona con tres estados: "cargando", "listo" y "error".
// `clave` identifica lo que se pide (si cambia, vuelve a cargar); `cargar` devuelve una promesa.
// `reintentar()` repite el pedido después de un error.
export default function useCarga(clave, cargar) {
  const [intento, setIntento] = useState(0);
  const [resultado, setResultado] = useState(null);
  const cargarRef = useRef(cargar);
  useEffect(() => {
    cargarRef.current = cargar;
  });

  const id = `${clave}#${intento}`;

  useEffect(() => {
    let vigente = true;
    cargarRef.current().then(
      (datos) => vigente && setResultado({ id, datos }),
      () => vigente && setResultado({ id, error: true }),
    );
    return () => {
      vigente = false;
    };
  }, [id]);

  const actual = resultado?.id === id ? resultado : null;
  return {
    estado: !actual ? "cargando" : actual.error ? "error" : "listo",
    datos: actual?.datos,
    reintentar: () => setIntento((i) => i + 1),
  };
}
