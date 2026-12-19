// Los dos botones de formato del editor (docs/panel.md). Funciones puras: reciben el texto y la
// selección (ini, fin) y devuelven el texto nuevo y la selección que queda.

// Cursiva: envuelve lo seleccionado en *…*; sin selección inserta ** con el cursor en el medio.
export function cursiva(texto, ini, fin) {
  if (ini === fin) {
    return { texto: `${texto.slice(0, ini)}**${texto.slice(fin)}`, ini: ini + 1, fin: ini + 1 };
  }
  return {
    texto: `${texto.slice(0, ini)}*${texto.slice(ini, fin)}*${texto.slice(fin)}`,
    ini: ini + 1,
    fin: fin + 1,
  };
}

// Separador de escena: *** en su propia línea, con una línea en blanco antes y después y sin
// duplicar líneas en blanco. Se inserta donde termina la selección (no borra nada escrito).
export function separador(texto, ini, fin) {
  const antes = texto.slice(0, fin).replace(/\s+$/, "");
  const despues = texto.slice(fin).replace(/^\s+/, "");
  const previo = antes ? `${antes}\n\n` : "";
  const resultado = `${previo}***\n\n${despues}`;
  const cursor = previo.length + 5;
  return { texto: resultado, ini: cursor, fin: cursor };
}
