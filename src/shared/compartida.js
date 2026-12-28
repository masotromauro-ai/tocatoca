// compartida-1 (28-dic-2026, Mauro: «para este usuario, que es el que van a usar los dos niños, puede preguntar y puede presentar la opción de acordeón o bandoneón al principio… no debe dificultar
// el desarrollo del sitio para Mariano y para los alumnos normales. Es un caso particular»). Una cuenta de alumno que usan varias personas. Lógica pura; banco pruebas/compartida.mjs.
// Se prende SÓLO con un dato en la ficha de esa cuenta: usuarios/{uid}.prefs.comparten = [{ id, nombre }, …]. Sin él, personasDe da null y nada de esto corre. Los nombres viven en la base.
// El avance de cada una: progreso/{uid}.por.{id} = { dias: { AAAA-MM-DD: lo mismo que mide la app por día }, acordeon }. La primera de la lista sigue con el `acordeon` de siempre de la cuenta.
const ID = /^[a-z0-9]{1,20}$/;
/** Quiénes comparten la cuenta, o null (lo normal). */
export function personasDe(ficha) {
  const l = ficha && ficha.rol === "alumno" && ficha.prefs && Array.isArray(ficha.prefs.comparten) ? ficha.prefs.comparten : [];
  const p = l.filter((x, i) => x && ID.test(x.id) && String(x.nombre || "").trim() && l.findIndex((y) => y && y.id === x.id) === i).slice(0, 4).map((x) => ({ id: x.id, nombre: String(x.nombre).trim().slice(0, 30) }));
  return p.length > 1 ? p : null;
}
const suyo = (d, id) => (d && d.por && d.por[id]) || {};
const primera = (personas, id) => !personas || !id || personas[0].id === id;
/** progreso/{uid} como lo ve esa persona: con SU acordeón y los compases que le cuestan a ella. */
export const leerDe = (d, personas, id) => (primera(personas, id) ? d : { ...d, acordeon: suyo(d, id).acordeon, cuestan: suyo(d, id).cuestan });
/** Lo que se guarda en progreso/{uid}, en el lugar de esa persona. */
export function guardarDe(campos, personas, id) {
  if (primera(personas, id) || !(campos.acordeon || campos.cuestan)) return campos;
  const { acordeon, cuestan, ...resto } = campos;
  return { ...resto, por: { [id]: { ...(acordeon ? { acordeon } : {}), ...(cuestan ? { cuestan } : {}) } } };
}
/** Sus días, con la forma de progreso/{uid}/dias. */
export const diasDe = (d, id, desde = "") => Object.entries(suyo(d, id).dias || {}).filter(([k]) => k >= desde).sort().map(([k, v]) => ({ id: k, ...v }));
/** Lo medido, anotado también a nombre de quien toca. */
export const anotarDe = (id, dia, doc) => ({ por: { [id]: { dias: { [dia]: doc } } } });
/** Quién toca ahora en este aparato ("" si la cuenta no se comparte, o es la primera): para no mezclar lo que queda en el teléfono. */
export function sufijo() { const c = typeof window !== "undefined" && window.__COMPARTE; return c && c.quien && !primera(c.personas, c.quien) ? "_" + c.quien : ""; }
