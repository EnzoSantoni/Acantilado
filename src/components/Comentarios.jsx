import { useState } from "react";
import { ErrorDeEnvio } from "../contenido/api.js";
import { enviarComentario } from "../contenido/index.js";
import Versalitas from "./Versalitas";
import Filete from "./Filete";
import { textos } from "../data/textos";

const t = textos.comentarios;

const campo =
  "block w-full min-h-11 border border-filete bg-fondo px-3 py-2 text-[18px] text-texto rounded-none focus:border-acento focus:outline-none focus-visible:border-acento";

// Mensaje a mostrar: el del servidor si lo mandó; si no, uno según el estado.
function mensajeDeError(error) {
  if (error instanceof ErrorDeEnvio) {
    if (error.mensaje) return error.mensaje;
    if (error.estado === 400) return t.errorInvalido;
    if (error.estado === 429) return t.errorSeguidos;
  }
  return t.errorGenerico;
}

function Formulario({ capitulo }) {
  const [nombre, setNombre] = useState("");
  const [texto, setTexto] = useState("");
  const [sitio, setSitio] = useState("");
  const [estado, setEstado] = useState("editando"); // editando | enviando | enviado
  const [error, setError] = useState(null);

  async function alEnviar(e) {
    e.preventDefault();
    if (estado === "enviando") return;
    setEstado("enviando");
    setError(null);
    try {
      await enviarComentario({ capitulo, nombre, texto, sitio });
      setEstado("enviado");
    } catch (err) {
      setError(mensajeDeError(err));
      setEstado("editando");
    }
  }

  if (estado === "enviado") {
    return (
      <p role="status" className="m-0 text-[19px] leading-[1.7] text-parrafo">
        {t.gracias}
      </p>
    );
  }

  return (
    <form onSubmit={alEnviar} className="flex flex-col gap-6">
      <p className="m-0 text-[19px] leading-[1.7] text-parrafo">{t.titulo}</p>
      <div>
        <Versalitas as="label" htmlFor="comentario-nombre" className="mb-2 block">
          {t.nombre}
        </Versalitas>
        <input
          id="comentario-nombre"
          type="text"
          name="nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          maxLength={t.maxNombre}
          required
          autoComplete="nickname"
          className={campo}
        />
      </div>
      <div>
        <Versalitas as="label" htmlFor="comentario-texto" className="mb-2 block">
          {t.comentario}
        </Versalitas>
        <textarea
          id="comentario-texto"
          name="texto"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={t.maxTexto}
          required
          rows={5}
          className={`${campo} resize-y leading-[1.5]`}
        />
      </div>
      {/* Campo trampa: fuera de la pantalla, sin foco y oculto a lectores de pantalla. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          {t.campoTrampa}
          <input
            type="text"
            name="sitio"
            value={sitio}
            onChange={(e) => setSitio(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="m-0 text-[17px] leading-[1.5] text-texto">
          {error}
        </p>
      )}
      <div>
        <button
          type="submit"
          disabled={estado === "enviando"}
          className="min-h-11 cursor-pointer rounded-none border-0 bg-texto px-7 py-[15px] text-[18px] text-fondo disabled:cursor-default"
        >
          {estado === "enviando" ? t.enviando : t.enviar}
        </button>
      </div>
    </form>
  );
}

// Al final de cada capítulo: los comentarios aprobados (si hay) y el formulario (siempre).
export default function Comentarios({ capitulo, comentarios = [] }) {
  return (
    <section aria-labelledby="comentarios-rotulo" className="relative mt-[72px]">
      <Filete />
      <Versalitas as="h3" id="comentarios-rotulo" className="m-0 mt-6 block font-normal">
        {t.rotulo}
      </Versalitas>
      {comentarios.length > 0 && (
        <ul className="m-0 mt-6 list-none p-0">
          {comentarios.map((c, i) => (
            <li key={`${c.creado}-${i}`}>
              {i > 0 && <Filete className="my-6" />}
              <p className="m-0 whitespace-pre-line text-[19px] italic leading-[1.7] text-parrafo [overflow-wrap:anywhere]">
                {c.texto}
              </p>
              <Versalitas as="p" className="m-0 mt-2 block tracking-[0.22em]">
                {c.nombre}
              </Versalitas>
            </li>
          ))}
        </ul>
      )}
      <div className={comentarios.length > 0 ? "mt-6 border-t border-filete pt-6" : "mt-6"}>
        <Formulario capitulo={capitulo} />
      </div>
    </section>
  );
}
