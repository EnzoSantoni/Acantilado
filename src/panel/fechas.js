import { textos } from "./textos";

// Fechas del panel: la API habla en ISO (UTC); Abril ve y carga hora de Argentina (UTC-3, sin horario de verano).
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const TRES_HORAS = 3 * 60 * 60 * 1000;

// Estado en palabras de Abril, con la fecha si sigue programado.
export function etiquetaEstado(item) {
  const efectivo = item.estadoEfectivo ?? item.estado;
  const nombre = textos.estados[efectivo] ?? efectivo;
  if (efectivo === "programado" && item.publicarEn) {
    return `${nombre} para el ${fechaLarga(aArgentina(item.publicarEn))}`;
  }
  return nombre;
}

// ISO (UTC) -> "AAAA-MM-DDTHH:mm" en hora de Argentina (lo que usa <input type="datetime-local">). "" si no hay.
export function aArgentina(iso) {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  return new Date(t - TRES_HORAS).toISOString().slice(0, 16);
}

// "AAAA-MM-DDTHH:mm" -> "15 de febrero a las 20:00".
export function fechaLarga(local) {
  if (!local) return "";
  const [dia, hora] = local.split("T");
  const [a, m, d] = dia.split("-").map(Number);
  const texto = `${d} de ${MESES[m - 1]} de ${a}`;
  return hora ? `${texto} a las ${hora}` : texto;
}
