// Likes de este navegador: la lista de ids de capítulo marcados, sin día.
import { CLAVE_LIKES, almacenamiento } from "./marcas.js";

export function leerLikes(storage = almacenamiento()) {
  if (!storage) return [];
  try {
    const lista = JSON.parse(storage.getItem(CLAVE_LIKES));
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

export function estaMarcado(capitulo, storage = almacenamiento()) {
  return leerLikes(storage).includes(capitulo);
}

export function guardarLike(capitulo, marcado, storage = almacenamiento()) {
  if (!storage) return;
  const sin = leerLikes(storage).filter((id) => id !== capitulo);
  try {
    storage.setItem(CLAVE_LIKES, JSON.stringify(marcado ? [...sin, capitulo] : sin));
  } catch {
    // sin lugar: no se guarda
  }
}
