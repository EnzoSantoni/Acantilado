import { useEffect, useState } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate, useOutletContext } from "react-router";
import { quienSoy, salirDeLaSesion } from "./api";
import Capitulo from "./Capitulo";
import Comentarios from "./Comentarios";
import Cuenta from "./Cuenta";
import Entrar from "./Entrar";
import Entrega from "./Entrega";
import Entregas from "./Entregas";
import Estadisticas from "./Estadisticas";
import Marco from "./Marco";
import Proximamente from "./Proximamente";
import { textos } from "./textos";

// Raíz del panel: pone el noindex, averigua si hay sesión y la comparte con las pantallas.
function Raiz() {
  const navigate = useNavigate();
  // undefined = todavía no se sabe; null = sin sesión; { mail } = con sesión.
  const [sesion, setSesion] = useState(undefined);
  const [errorRed, setErrorRed] = useState(false);
  // Comentarios pendientes de moderar (para el menú); null = no se sabe.
  const [pendientes, setPendientes] = useState(null);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    const titulo = document.title;
    document.title = textos.titulo;
    return () => {
      meta.remove();
      document.title = titulo;
    };
  }, []);

  useEffect(() => {
    let vigente = true;
    quienSoy().then(
      (r) => {
        if (!vigente) return;
        setSesion(r.status === 200 && r.datos?.mail ? { mail: r.datos.mail } : null);
      },
      () => vigente && setErrorRed(true),
    );
    return () => {
      vigente = false;
    };
  }, []);

  async function salir() {
    try {
      await salirDeLaSesion();
    } catch {
      // Sin conexión: igual se vuelve al formulario; la cookie vence sola.
    }
    setSesion(null);
    navigate("/panel", { replace: true });
  }

  if (errorRed) {
    return <p role="alert" className="m-0 px-6 py-24 text-center text-[17px] text-parrafo">{textos.errorRed}</p>;
  }
  if (sesion === undefined) {
    return <p role="status" className="m-0 px-6 py-24 text-center text-[17px] text-secundario">{textos.cargando}</p>;
  }
  return (
    <Outlet context={{ sesion, setSesion, salir, pendientes, setPendientes }} />
  );
}

// Solo con sesión: sin ella, lleva al formulario y después vuelve a donde iba.
function ConSesion() {
  const contexto = useOutletContext();
  const location = useLocation();
  if (!contexto.sesion) {
    return (
      <Navigate
        to="/panel"
        replace
        state={{ desde: location.pathname + location.search }}
      />
    );
  }
  return <Marco />;
}

export default function Panel() {
  return (
    <Routes>
      <Route element={<Raiz />}>
        <Route index element={<main className="px-6 py-16"><Entrar /></main>} />
        <Route element={<ConSesion />}>
          <Route path="entregas" element={<Entregas />} />
          <Route path="entregas/:id" element={<Entrega />} />
          <Route path="capitulos/:id" element={<Capitulo />} />
          <Route path="comentarios" element={<Comentarios />} />
          <Route path="estadisticas" element={<Estadisticas />} />
          <Route path="portada" element={<Proximamente titulo={textos.menu.portada} />} />
          <Route path="cuenta" element={<Cuenta />} />
          <Route path="*" element={<Navigate to="/panel/entregas" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
