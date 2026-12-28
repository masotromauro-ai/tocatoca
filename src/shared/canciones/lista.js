// lista-1 (7-dic-2026) — cómo se arma la lista de canciones que ve una persona (lógica pura: la prueba es pruebas/contenido.mjs).
import { CANCIONES } from "../bandoneon/canciones.js";
import { validar } from "../bandoneon/cancion.js";

/** Un documento de la base → una canción lista para `preparar` (con el id «b-…» para que no choque con el de las del sitio). */
export function aCancion(d) {
  return { ...d, id: "b-" + d.id, dbId: d.id, origen: "base" };
}
export const esDeBase = (c) => c && c.origen === "base";

/** Junta las del sitio y las de la base (las válidas) en el orden en que se ofrecen: del sitio, publicadas de otros, las que el administrador compartió con la persona y, al final, las propias. */
export function juntar(base, yoId, esAdmin = false) {
  const buenas = (base || []).map(aCancion).filter((c) => validar(c).length === 0);
  const publicadas = buenas.filter((c) => c.publicada && c.dueno !== yoId), mias = buenas.filter((c) => c.dueno === yoId);
  const conmigo = buenas.filter((c) => !c.publicada && c.dueno !== yoId && Array.isArray(c.para) && c.para.includes(yoId));
  // El administrador lee TODAS (las reglas se lo dejan): también las privadas de otros (por ej. las que carga el agente), para poder practicarlas y revisarlas.
  const ajenas = esAdmin ? buenas.filter((c) => !c.publicada && c.dueno !== yoId && !(Array.isArray(c.para) && c.para.includes(yoId))) : [];
  return [...CANCIONES.map((c) => ({ ...c, origen: "sitio" })), ...publicadas, ...conmigo, ...ajenas, ...mias];
}

/** Las que se le pueden dejar de tarea a una clase: las que TODOS sus alumnos pueden abrir (del sitio, publicadas, o compartidas con cada uno). 28-dic-2026: antes un arreglo compartido sólo con los alumnos de un profesor no se ofrecía. */
export function paraLaClase(canciones, alumnos = []) {
  return (canciones || []).filter((c) => c.origen === "sitio" || c.publicada || (alumnos.length > 0 && Array.isArray(c.para) && alumnos.every((id) => c.para.includes(id) || c.dueno === id)));
}
