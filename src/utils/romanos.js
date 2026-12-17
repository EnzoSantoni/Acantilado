// Convierte un entero positivo (1 a 3999) a número romano: 1 -> I, 4 -> IV, 12 -> XII.
const TABLA = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

export function aRomano(n) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return "";
  let resto = n;
  let salida = "";
  for (const [valor, simbolo] of TABLA) {
    while (resto >= valor) {
      salida += simbolo;
      resto -= valor;
    }
  }
  return salida;
}
