export const entregas = [
  {
    numero: 1,
    titulo: "La luz en el acantilado",
    estado: "publicada",
    fecha: "19 de diciembre de 2026",
    fechaCorta: "19 de diciembre",
    mesPrevisto: null,
    rango: "Capítulos 1 a 3",
    lectura: "10 minutos de lectura",
    capitulos: [
      { numero: 1, titulo: null, archivo: "capitulo-1.md" },
      { numero: 2, titulo: "La luz puede susurrarte historias", archivo: "capitulo-2.md" },
      { numero: 3, titulo: null, archivo: "capitulo-3.md" },
    ],
    cierre: [
      "Hasta acá llega lo que está escrito. La segunda entrega sale en febrero, en esta misma página.",
      "Aviso cuando esté, y mientras tanto voy contando cómo avanza lo que falta.",
    ],
    colofon:
      "Para anunciar esta entrega se imprimieron doscientas hojas numeradas, cada una con un fragmento, repartidas en mano en la Noche de las Librerías, avenida Corrientes, el 19 de diciembre de 2026.",
  },
  {
    numero: 2,
    titulo: null,
    estado: "proxima",
    fecha: null,
    fechaCorta: null,
    mesPrevisto: "Febrero",
    rango: "Capítulos 4 a 6",
    lectura: null,
    capitulos: [],
    cierre: [],
    colofon: null,
  },
  {
    numero: 3,
    titulo: null,
    estado: "proxima",
    fecha: null,
    fechaCorta: null,
    mesPrevisto: "Marzo",
    rango: "Capítulos 7 a 9",
    lectura: null,
    capitulos: [],
    cierre: [],
    colofon: null,
  },
];

export const lugares = [
  { lugar: "Palermo y Belgrano", detalle: "Códigos QR pegados en la calle", fecha: "Nov 2026" },
  {
    lugar: "Noche de las Librerías, avenida Corrientes",
    detalle: "Entrega I · hojas numeradas 1 a 200",
    fecha: "19 dic 2026",
  },
  { lugar: "Encuentros de lectura, CABA", detalle: null, fecha: "Próximamente" },
];
