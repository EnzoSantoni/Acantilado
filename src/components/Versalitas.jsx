// Texto en versalitas: 13px, mayúsculas por CSS, color secundario.
// espaciado: "normal" (0.22em), "medio" (0.2em) o "corto" (0.14em).
const ESPACIADOS = {
  normal: "tracking-[0.22em]",
  medio: "tracking-[0.2em]",
  corto: "tracking-[0.14em]",
};

export default function Versalitas({
  as: Etiqueta = "span",
  espaciado = "normal",
  className = "",
  children,
  ...resto
}) {
  const clases = `text-[13px] uppercase text-secundario ${ESPACIADOS[espaciado] ?? ESPACIADOS.normal} ${className}`;
  return (
    <Etiqueta className={clases.trim()} {...resto}>
      {children}
    </Etiqueta>
  );
}
