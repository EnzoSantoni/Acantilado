import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useOutletContext } from "react-router";
import { pedir } from "./api";
import { textos } from "./textos";

const t = textos.menu;
const SECCIONES = [
  ["/panel/entregas", t.entregas],
  ["/panel/comentarios", t.comentarios],
  ["/panel/estadisticas", t.estadisticas],
  ["/panel/portada", t.portada],
  ["/panel/cuenta", t.cuenta],
];

const claseLink = ({ isActive }) =>
  `inline-flex min-h-11 items-center text-[17px] no-underline hover:text-acento-hover ${
    isActive ? "text-texto underline underline-offset-4" : "text-acento"
  }`;

// Barra del panel: nombre del sitio y menú (en el celular se abre con un botón).
export default function Marco() {
  const contexto = useOutletContext();
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);
  const { setPendientes } = contexto;

  // La cantidad de pendientes se lee una vez al entrar; si falla, el menú queda sin número.
  useEffect(() => {
    let vigente = true;
    pedir("GET", "/api/panel/comentarios?estado=pendiente").then(
      (r) => {
        if (vigente && r.status === 200 && r.pendientes != null) setPendientes(r.pendientes);
      },
      () => {},
    );
    return () => {
      vigente = false;
    };
  }, [setPendientes]);

  return (
    <>
      <header className="border-b border-filete px-6">
        <div className="mx-auto flex max-w-[860px] flex-wrap items-center justify-between gap-x-6">
          <Link
            to="/panel/entregas"
            onClick={cerrar}
            className="inline-flex min-h-11 items-center text-[19px] text-texto no-underline"
          >
            {textos.sitio}
          </Link>
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls="menu-panel"
            onClick={() => setAbierto((a) => !a)}
            className="inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 font-[inherit] text-[17px] text-acento hover:text-acento-hover sm:hidden"
          >
            {abierto ? t.cerrar : t.abrir}
          </button>
          <nav
            id="menu-panel"
            aria-label={t.etiqueta}
            className={`${abierto ? "flex" : "hidden"} w-full flex-col sm:flex sm:w-auto sm:flex-row sm:items-center sm:gap-6`}
          >
            {SECCIONES.map(([ruta, nombre]) => (
              <NavLink key={ruta} to={ruta} onClick={cerrar} className={claseLink}>
                {ruta === "/panel/comentarios" && contexto.pendientes > 0
                  ? `${nombre} (${contexto.pendientes})`
                  : nombre}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => {
                cerrar();
                contexto.salir();
              }}
              className="inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 text-left font-[inherit] text-[17px] text-acento hover:text-acento-hover"
            >
              {t.salir}
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[860px] px-6 py-10">
        <Outlet context={contexto} />
      </main>
    </>
  );
}
