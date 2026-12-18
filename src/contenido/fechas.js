// Las fechas llegan de la API en ISO (UTC) y se muestran en hora de Argentina.
const zona = "America/Argentina/Buenos_Aires";

function formatear(iso, opciones) {
  return new Intl.DateTimeFormat("es-AR", { timeZone: zona, ...opciones }).format(new Date(iso));
}

// "19 de diciembre de 2026"
export const fechaLarga = (iso) =>
  iso ? formatear(iso, { day: "numeric", month: "long", year: "numeric" }) : null;

// "19 de diciembre"
export const fechaCorta = (iso) =>
  iso ? formatear(iso, { day: "numeric", month: "long" }) : null;

// "Febrero"
export function mes(iso) {
  if (!iso) return null;
  const m = formatear(iso, { month: "long" });
  return m.charAt(0).toUpperCase() + m.slice(1);
}
