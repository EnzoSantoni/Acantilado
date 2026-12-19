// Filtro de malas palabras en castellano (rioplatense y general) para los comentarios.
// Primera versión armada por Claude: la revisan Enzo y Abril en el deploy de `dev`.
//
// Se compara sin mayúsculas ni tildes y por palabra entera, así que "disputa" o
// "computadora" no frenan por contener "puta". No están, a propósito, las palabras
// que también son de uso normal y frenarían texto legítimo: "concha" (de mar), "orto"
// (el orto del sol), "zorra" y "perra" (animales), "bastardo", "pendejo", "culo",
// "pito", "mierda", "carajo", "boludo", "cagón".

// Cada forma (género y número incluidos), más siglas y frases pegadas.
const SUELTAS = [
  'puta',
  'putas',
  'puto',
  'putos',
  'putita',
  'putito',
  'putitas',
  'putitos',
  'pelotudo',
  'pelotuda',
  'pelotudos',
  'pelotudas',
  'forro',
  'forra',
  'forros',
  'forras',
  'conchudo',
  'conchuda',
  'conchudos',
  'conchudas',
  'reconchudo',
  'reconchuda',
  'pajero',
  'pajera',
  'pajeros',
  'pajeras',
  'cabron',
  'cabrona',
  'cabrones',
  'cabronas',
  'maricon',
  'maricones',
  'marica',
  'maricas',
  'trolo',
  'trola',
  'trolos',
  'trolas',
  'culiado',
  'culiada',
  'culiados',
  'culiadas',
  'culiao',
  'culiaos',
  'idiota',
  'idiotas',
  'imbecil',
  'imbeciles',
  'estupido',
  'estupida',
  'estupidos',
  'estupidas',
  'mogolico',
  'mogolica',
  'mogolicos',
  'mogolicas',
  'subnormal',
  'subnormales',
  'retardado',
  'retardada',
  'retardados',
  'retardadas',
  'gilipollas',
  'cojudo',
  'cojuda',
  'cojudos',
  'cojudas',
  'malparido',
  'malparida',
  'malparidos',
  'malparidas',
  'hijueputa',
  'hijoputa',
  'hijodeputa',
  'hijosdeputa',
  'sudaca',
  'sudacas',
  'verga',
  'vergas',
  'pija',
  'pijas',
  'pijudo',
  'chupapija',
  'chupapijas',
  'conchatumadre',
  'conchadetumadre',
  'reconchatumadre',
  'hdp',
  'ctm',
  'lpm',
  'hpta',
]

export const MALAS_PALABRAS = new Set(SUELTAS)

/** Minúsculas, sin tildes ni diéresis, y sin letras repetidas 3 o más veces ("putaaa"). */
export function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/(.)\1{2,}/g, '$1')
}

/** `true` si el texto tiene alguna palabra entera de la lista. */
export function tieneMalasPalabras(texto) {
  const palabras = normalizarTexto(texto).split(/[^a-z0-9]+/)
  return palabras.some((p) => p !== '' && MALAS_PALABRAS.has(p))
}
