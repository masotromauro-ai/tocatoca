// partitura-1 (28-dic-2026) — ¿se puede tocar esta canción en el teclado? Pura (la prueba es pruebas/partitura.mjs).
// En cada momento, todo lo que arranca junto tiene que estar en la MISMA dirección del fuelle (el fuelle es uno para las dos manos).
import { DEFS_L, DEFS_R } from "../bandoneon/layouts.js";
import { contexto } from "../bandoneon/guiada.js";
import { eventosDe } from "../bandoneon/dosmanos.js";
import { FUELLES } from "../bandoneon/cancion.js";
let mem = null;
const alturas = () => (mem ||= Object.fromEntries(FUELLES.map((f) => { const c = contexto(DEFS_L, DEFS_R, f); return [f, { L: new Set(c.items.L.map((i) => i.midi)), R: new Set(c.items.R.map((i) => i.midi)) }]; })));
export function rangoDelTeclado() { const a = alturas(), de = (m) => { const v = [...a.abre[m], ...a.cierra[m]]; return [Math.min(...v), Math.max(...v)]; }; return { L: de("L"), R: de("R") }; }
const eventos = (c) => { const e = eventosDe(c); if (!(c.izq && c.izq.length) && c.mano === "L") e.forEach((x) => x.notas.forEach((n) => { n.mano = "L"; })); return e; };
const faltan = (e, f) => e.notas.filter((x) => !alturas()[f][x.mano].has(x.n.midi));

/** Los momentos que no se pueden tocar: { compases: [números, contando desde 1], notas: cuántas sobran }. */
export function noTocable(c) {
  const largo = (c.compas[0] * 4) / c.compas[1], compases = new Set(); let notas = 0;
  for (const e of eventos(c)) { const n = Math.min(...FUELLES.map((f) => faltan(e, f).length)); if (n) { notas += n; compases.add(1 + Math.floor(e.t / largo + 1e-6)); } }
  return { compases: [...compases], notas };
}
/** La canción sin las notas que no se pueden tocar: en cada momento se elige la dirección en la que quedan más. */
export function soloTocable(c) {
  const fuera = new Set();
  for (const e of eventos(c)) { const [a, b] = FUELLES.map((f) => faltan(e, f)); (a.length <= b.length ? a : b).forEach((x) => fuera.add(x.n)); }
  const izq = (c.izq || []).filter((n) => !fuera.has(n));
  return { ...c, notas: c.notas.filter((n) => !fuera.has(n)), ...(c.izq ? { izq } : {}) };
}
