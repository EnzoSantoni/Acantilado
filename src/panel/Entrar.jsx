import { useState } from "react";
import { Navigate, useLocation, useOutletContext } from "react-router";
import { entrar, quienSoy } from "./api";
import { Aviso, Boton, Campo } from "./componentes";
import { textos } from "./textos";

const t = textos.entrar;

function mensajeDe(status) {
  if (status === 401) return t.invalido;
  if (status === 423) return t.bloqueada;
  if (status === 429) return t.demasiados;
  if (status === 413) return textos.demasiadoGrande;
  if (status === 403) return textos.noPermitido;
  return textos.errorGeneral;
}

// Destino después de entrar: donde iba (si era del panel) o Entregas.
function destinoDe(location) {
  const desde = location.state?.desde;
  return typeof desde === "string" && desde.startsWith("/panel/") ? desde : "/panel/entregas";
}

export default function Entrar() {
  const { sesion, setSesion } = useOutletContext();
  const location = useLocation();
  const [mail, setMail] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (sesion) return <Navigate to={destinoDe(location)} replace />;

  async function enviar(e) {
    e.preventDefault();
    if (!mail.trim() || !contrasena) {
      setError(t.faltan);
      return;
    }
    setError("");
    setEnviando(true);
    try {
      const r = await entrar(mail.trim(), contrasena);
      if (r.status !== 204) {
        setError(mensajeDe(r.status));
        return;
      }
      const quien = await quienSoy();
      if (quien.status === 200 && quien.datos?.mail) {
        setSesion({ mail: quien.datos.mail });
      } else {
        setError(textos.errorGeneral);
      }
    } catch {
      setError(textos.errorRed);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto max-w-[420px]">
      <h1 className="m-0 mb-8 text-[28px] font-normal text-texto">{t.titulo}</h1>
      <form onSubmit={enviar} noValidate>
        <Campo
          etiqueta={t.mail}
          type="email"
          name="mail"
          autoComplete="username"
          autoCapitalize="none"
          value={mail}
          onChange={(e) => setMail(e.target.value)}
        />
        <Campo
          etiqueta={t.contrasena}
          type="password"
          name="contrasena"
          autoComplete="current-password"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
        />
        {error && <Aviso>{error}</Aviso>}
        <Boton disabled={enviando}>{enviando ? t.entrando : t.boton}</Boton>
      </form>
    </div>
  );
}
