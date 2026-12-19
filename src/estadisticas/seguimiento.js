// Lógica pura de las estadísticas: cuándo cuenta una visita, una lectura y cada marca de avance.
// No toca React ni el DOM: todo entra por parámetros, para probarla con temporizadores falsos.

export const SEGUNDOS_VISITA = 10;
export const SEGUNDOS_LECTURA = 30;
export const PORCENTAJE_LECTURA = 25;
export const MARCAS_AVANCE = [25, 50, 75, 100];

// destino: "portada" o el id del capítulo.
// marcas: { disponible, tiene(clave), guardar(clave) }.
// avisar(aviso): devuelve una promesa que resuelve true si el aviso llegó bien.
// visible(): true si la página está a la vista; el tiempo solo corre entonces.
export function crearSeguimiento({
  destino,
  esCapitulo = false,
  marcas,
  avisar,
  visible,
  intervalo = setInterval,
  limpiarIntervalo = clearInterval,
}) {
  let segundos = 0;
  let porcentaje = 0;
  let timer = null;
  const enCurso = new Set();
  const descartadas = new Set(); // si un aviso falló, no se reintenta en esta visita a la página

  async function contar(clave, aviso) {
    if (!marcas.disponible || marcas.tiene(clave) || enCurso.has(clave) || descartadas.has(clave)) {
      return;
    }
    enCurso.add(clave);
    try {
      if (await avisar(aviso)) marcas.guardar(clave);
      else descartadas.add(clave);
    } catch {
      descartadas.add(clave);
    } finally {
      enCurso.delete(clave);
    }
  }

  function revisar() {
    if (segundos >= SEGUNDOS_VISITA) {
      contar(`visita:${destino}`, { tipo: "visita", destino });
    }
    if (esCapitulo && segundos >= SEGUNDOS_LECTURA && porcentaje >= PORCENTAJE_LECTURA) {
      contar(`lectura:${destino}`, { tipo: "lectura", destino });
    }
  }

  const segundosNecesarios = esCapitulo ? SEGUNDOS_LECTURA : SEGUNDOS_VISITA;

  function detener() {
    if (timer !== null) limpiarIntervalo(timer);
    timer = null;
  }

  function tic() {
    if (!visible()) return;
    segundos += 1;
    revisar();
    if (segundos >= segundosNecesarios) detener();
  }

  timer = intervalo(tic, 1000);

  return {
    // Hasta qué porcentaje del texto llegó el final de la pantalla (0 a 100).
    avance(p) {
      if (!esCapitulo) return;
      porcentaje = Math.max(porcentaje, p);
      for (const marca of MARCAS_AVANCE) {
        if (porcentaje >= marca) {
          contar(`avance:${destino}:${marca}`, { tipo: "avance", destino, porcentaje: marca });
        }
      }
      revisar();
    },
    detener,
  };
}
