import { textos } from "../data/textos";

// Botón de Instagram: link real, se abre en una pestaña nueva.
export default function BotonInstagram({ className = "" }) {
  return (
    <a
      href={textos.instagramUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-block min-h-11 bg-texto px-7 py-[15px] text-[18px] text-fondo ${className}`.trim()}
    >
      {textos.instagramBoton}
    </a>
  );
}
