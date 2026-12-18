import { useState } from "react";
import { useOutletContext } from "react-router";
import { cambiarContrasena, quienSoy } from "./api";
import { Aviso, Boton, Campo } from "./componentes";
import { textos } from "./textos";

const t = textos.cuenta;
const MINIMO = 10;

export default function Cuenta() {
  const { sesion, setSesion, salir } = useOutletContext();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [aviso, setAviso] = useState(null); // { tipo, texto }
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setAviso(null);
    if (!actual || !nueva || !repetida) {
      setAviso({ tipo: "error", texto: t.faltan });
      return;
    }
    if (nueva.length < MINIMO) {
      setAviso({ tipo: "error", texto: t.corta });
      return;
    }
    if (nueva !== repetida) {
      setAviso({ tipo: "error", texto: t.distintas });
      return;
    }
    setEnviando(true);
    try {
      const r = await cambiarContrasena(actual, nueva);
      if (r.status === 204) {
        setActual("");
        setNueva("");
        setRepetida("");
        setAviso({ tipo: "ok", texto: t.listo });
      } else if (r.status === 401) {
        // Contraseña actual mala o sesión vencida: se distingue mirando la sesión.
        const quien = await quienSoy();
        if (quien.status === 401) {
          setSesion(null);
        } else {
          setAviso({ tipo: "error", texto: t.actualMala });
        }
      } else if (r.status === 400) {
        setAviso({ tipo: "error", texto: r.datos?.error || t.corta });
      } else if (r.status === 413) {
        setAviso({ tipo: "error", texto: textos.demasiadoGrande });
      } else if (r.status === 403) {
        setAviso({ tipo: "error", texto: textos.noPermitido });
      } else {
        setAviso({ tipo: "error", texto: textos.errorGeneral });
      }
    } catch {
      setAviso({ tipo: "error", texto: textos.errorRed });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="max-w-[420px]">
      <h1 className="m-0 mb-2 text-[28px] font-normal text-texto">{t.titulo}</h1>
      <p className="m-0 mb-8 text-[17px] text-secundario">
        {t.sesion} {sesion.mail}.
      </p>
      <h2 className="m-0 mb-5 text-[21px] font-normal text-texto">{t.cambiar}</h2>
      <form onSubmit={enviar} noValidate>
        <Campo
          etiqueta={t.actual}
          type="password"
          autoComplete="current-password"
          value={actual}
          onChange={(e) => setActual(e.target.value)}
        />
        <Campo
          etiqueta={t.nueva}
          ayuda={t.ayuda}
          type="password"
          autoComplete="new-password"
          value={nueva}
          onChange={(e) => setNueva(e.target.value)}
        />
        <Campo
          etiqueta={t.repetir}
          type="password"
          autoComplete="new-password"
          value={repetida}
          onChange={(e) => setRepetida(e.target.value)}
        />
        {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}
        <Boton disabled={enviando}>{enviando ? t.guardando : t.boton}</Boton>
      </form>
      <div className="mt-10 border-t border-filete pt-5">
        <button
          type="button"
          onClick={salir}
          className="inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 font-[inherit] text-[17px] text-acento hover:text-acento-hover"
        >
          {textos.menu.salir}
        </button>
      </div>
    </div>
  );
}
