// @motor
// afinacion-2 (22-dic-2026, Mauro: «un 440 es la frecuencia normal para un teclado… para el bandoneón en general van otras frecuencias, 446, 443… cuadro en el que la persona puede elegir en qué frecuencia
// está afinando su bandoneón»): el LA4 DE REFERENCIA de quien toca. La escucha (mic.js) busca cada nota a partir de él (antes, 440 fijo: sólo toleraba ~±40 centésimas), y los «¢» que dice la
// pantalla son contra ÉL. Una sola preferencia por aparato, en CLAVES.escucha junto con el umbral (`ref`, en Hz). Sin React; pura salvo leer y guardar.
import { CLAVES } from "../claves.js";

export const REF_INICIAL = 440, REF_MIN = 430, REF_MAX = 450, REF_PASO = 0.5;
export const REF_COMUNES = [440, 442, 443, 444, 446];   // las que se ofrecen de un toque
/** Un La4 válido (430 a 450 Hz, con un decimal); lo que no es número vuelve a 440. */
export const entreRef = (hz) => { const n = Number(hz); return Number.isFinite(n) ? Math.round(Math.max(REF_MIN, Math.min(REF_MAX, n)) * 10) / 10 : REF_INICIAL; };
/** Cuántas centésimas de semitono está `ref` por encima de 440 (446 → +23,5). */
export const centsDeRef = (ref) => 1200 * Math.log2(entreRef(ref) / 440);
/** El La4 que corresponde a una afinación general de `cents` sobre 440 (la mediana de una calibración). Pura. */
export const refDeCents = (cents) => entreRef(440 * Math.pow(2, (Number.isFinite(cents) ? cents : 0) / 1200));
/** Los Hz de una nota (midi) con ese La4. */
export const hzDe = (midi, ref = REF_INICIAL) => entreRef(ref) * Math.pow(2, (midi - 69) / 12);
/** Cents contra 440 → cents contra `ref` (y al revés con `aAbsolutos`). Se guarda siempre contra 440, así lo guardado no cambia si después se cambia el La. */
export const contraRef = (cents, ref) => (Number.isFinite(cents) ? Math.round((cents - centsDeRef(ref)) * 10) / 10 : cents);
export const aAbsolutos = (cents, ref) => (Number.isFinite(cents) ? Math.round((cents + centsDeRef(ref)) * 10) / 10 : cents);

const leer = () => { try { const v = JSON.parse(localStorage.getItem(CLAVES.escucha) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
export const leerRef = () => { const v = leer(); return v.ref === undefined ? REF_INICIAL : entreRef(v.ref); };
/** Guarda el La4 SIN pisar el umbral (comparten clave) y avisa a las escuchas abiertas y a quien muestre el número («bandomaps-ref»). */
export function guardarRef(hz) {
  const n = entreRef(hz), v = leer(); v.ref = n;
  try { localStorage.setItem(CLAVES.escucha, JSON.stringify(v)); } catch (e) {}
  try { window.dispatchEvent(new CustomEvent("bandomaps-ref", { detail: n })); } catch (e) {}
  return n;
}
