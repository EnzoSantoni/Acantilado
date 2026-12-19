import { aRomano } from "../utils/romanos";
import { Aviso } from "./componentes";
import { textos } from "./textos";
import { textoDeError, useCarga } from "./useCarga";

const t = textos.estadisticas;
const MARCAS = [25, 50, 75, 100];

function Total({ etiqueta, valor }) {
  return (
    <div className="border-b border-filete py-3">
      <dt className="text-[16px] text-secundario">{etiqueta}</dt>
      <dd className="m-0 text-[28px] leading-[1.2] text-texto">{valor}</dd>
    </div>
  );
}

export default function Estadisticas() {
  const { res, cargando } = useCarga("/api/panel/estadisticas");

  let cuerpo;
  if (res?.red) cuerpo = <Aviso>{textos.errorRed}</Aviso>;
  else if (res && res.status !== 200) cuerpo = <Aviso>{textoDeError(res)}</Aviso>;
  else if (!res) cuerpo = <p role="status" className="m-0 text-[17px] text-secundario">{textos.cargando}</p>;
  else {
    const { totales, capitulos } = res.datos;
    const lista = capitulos
      .slice()
      .sort((a, b) => (a.entrega ?? 0) - (b.entrega ?? 0) || a.numero - b.numero);
    cuerpo = (
      <>
        <section>
          <h2 className="m-0 mb-3 text-[21px] font-normal text-texto">{t.resumen}</h2>
          <dl className="m-0 mb-10 border-t border-filete">
            <Total etiqueta={t.visitas} valor={totales.visitas} />
            <Total etiqueta={t.visitasPortada} valor={totales.visitasPortada} />
            <Total etiqueta={t.visitasCapitulos} valor={totales.visitasCapitulos} />
            <Total etiqueta={t.lecturas} valor={totales.lecturas} />
            <Total etiqueta={t.likes} valor={totales.likes} />
          </dl>
        </section>
        <section>
          <h2 className="m-0 mb-3 text-[21px] font-normal text-texto">{t.porCapitulo}</h2>
          {lista.length === 0 ? (
            <p className="m-0 mb-10 text-[19px] text-parrafo">{t.vacio}</p>
          ) : (
            <ul className="m-0 mb-10 list-none border-t border-filete p-0">
              {lista.map((c) => (
                <li key={c.id} className="border-b border-filete py-4">
                  <p className="m-0 mb-1 text-[19px] text-texto">
                    {t.capitulo(c.entrega == null ? "—" : aRomano(c.entrega), c.numero)}
                  </p>
                  <p className="m-0 mb-1 text-[17px] text-parrafo">
                    {t.visitas}: {c.visitas} · {t.lecturas}: {c.lecturas} · {t.likes}: {c.likes}
                  </p>
                  <p className="m-0 text-[16px] text-secundario">
                    {t.avance}: {MARCAS.map((p) => t.llegaron(p, c.avance[p])).join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="m-0 mb-3 text-[21px] font-normal text-texto">{t.ayudaTitulo}</h2>
          {t.ayuda.map((linea) => (
            <p key={linea} className="m-0 mb-2 text-[16px] text-secundario">
              {linea}
            </p>
          ))}
        </section>
      </>
    );
  }

  return (
    <>
      <h1 className="m-0 mb-6 text-[28px] font-normal text-texto" aria-busy={cargando}>
        {t.titulo}
      </h1>
      {cuerpo}
    </>
  );
}
