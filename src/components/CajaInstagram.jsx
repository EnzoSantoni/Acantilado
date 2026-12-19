import BotonInstagram from "./BotonInstagram";

// Caja "Cómo enterarte de la próxima": un solo botón, sin formulario de mail.
export default function CajaInstagram({ titulo, parrafo }) {
  return (
    <section
      aria-labelledby="titulo-instagram"
      className="border border-filete bg-caja px-8 py-9"
    >
      <h2 id="titulo-instagram" className="m-0 text-[26px] font-medium text-texto">
        {titulo}
      </h2>
      <p className="m-0 mt-4 mb-4 text-[18px] leading-[1.6] text-parrafo">
        {parrafo}
      </p>
      <BotonInstagram />
    </section>
  );
}
