// Qué se contó y qué día, en localStorage (docs/estadisticas.md). Nada de esto viaja al servidor.

export const CLAVE_CONTADO = "acantilado:contado";
export const CLAVE_LIKES = "acantilado:likes";

const HORAS_ARGENTINA = 3; // UTC−3 fijo, sin horario de verano

// "El día" de Argentina como YYYY-MM-DD.
export function diaArgentina(fecha = new Date()) {
  return new Date(fecha.getTime() - HORAS_ARGENTINA * 3600 * 1000).toISOString().slice(0, 10);
}

// localStorage, o null si no está disponible (navegación privada estricta).
export function almacenamiento() {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const prueba = "acantilado:prueba";
    s.setItem(prueba, "1");
    s.removeItem(prueba);
    return s;
  } catch {
    return null;
  }
}

// Marcas del día. Con `storage` null no cuenta nada: mejor de menos que de más.
export function crearMarcas({ storage = almacenamiento(), hoy = () => diaArgentina() } = {}) {
  function leer() {
    try {
      const dato = JSON.parse(storage.getItem(CLAVE_CONTADO));
      if (dato && dato.dia === hoy() && Array.isArray(dato.marcas)) return dato;
    } catch {
      // dato roto: se empieza de cero
    }
    return { dia: hoy(), marcas: [] };
  }
  return {
    disponible: storage !== null,
    tiene(clave) {
      return storage === null ? true : leer().marcas.includes(clave);
    },
    guardar(clave) {
      if (storage === null) return;
      const dato = leer();
      if (dato.marcas.includes(clave)) return;
      dato.marcas.push(clave);
      try {
        storage.setItem(CLAVE_CONTADO, JSON.stringify(dato));
      } catch {
        // sin lugar: no se guarda
      }
    },
  };
}
