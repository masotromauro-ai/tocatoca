/* ═══════════════════════════════════════════════════════════
   cuenta/niveles.js — los NIVELES de los alumnos y el paquete que trae cada uno.
   Sello: niveles-1 (10-dic-2026, Mauro: «un usuario se puede determinar en niveles y tiene que poder registrarse… principiante, intermedio, o
   avanzado. De esta forma, el administrador del sitio desarrolla paquetes de funciones o habilita ejercicios para cada uno de los niveles»).

   Lógica PURA (sin pantalla ni Firebase): la prueba pruebas/niveles.mjs con node a secas. Guía para entender el criterio: GUIA-NIVELES.md.

   Qué ve un alumno = tres capas que se SUMAN (nunca se restan):
     1. Lo básico, que tiene todo alumno: Práctica guiada, Canciones, Mis tareas, Colores y Quintas.
     2. El PAQUETE de su nivel (`usuarios/{uid}.nivel`): herramientas (las mismas de habilitaciones.js) y qué series de la Práctica guiada
        se le ofrecen. Lo arma el administrador en Administración → Niveles y se guarda en `config/niveles` (un solo documento).
     3. Lo que le sumó su profesor o el administrador a ÉL (`habilitaciones/{uid}`, como hasta ahora).
   Un alumno sin nivel (las cuentas de antes del 10-dic) no recibe paquete: ve lo básico + lo suyo, igual que antes, y todas las series.

   El PROFESOR: el administrador puede ponerle un LÍMITE (`habilitaciones/{uid del profesor}`: las herramientas que él usa y puede dar). Sin
   límite, puede todo. Dentro de su límite, el profesor habilita directo a sus alumnos; lo que pide fuera de él queda como pedido para el administrador.
   ═══════════════════════════════════════════════════════════ */
import { limpiar } from "./habilitaciones.js";
export const VERSION = "niveles-2";   // niveles-2 (11-dic-2026): los paquetes de base no traen herramientas en desarrollo; sólo cambian los ejercicios

export const NIVELES = [
  { id: "inicial", etiqueta: "Principiante", texto: "Recién empiezo o toco hace poco: quiero conocer el teclado y mis primeras canciones." },
  { id: "intermedio", etiqueta: "Intermedio", texto: "Ya toco melodías y escalas: quiero ordenar el teclado y sumar teoría." },
  { id: "avanzado", etiqueta: "Avanzado", texto: "Toco con soltura: quiero todas las herramientas, la armonía y los acordes." },
];
export const IDS_NIVEL = NIVELES.map((n) => n.id);
export const nivelValido = (n) => IDS_NIVEL.includes(n);
export const etiquetaNivel = (n) => (NIVELES.find((x) => x.id === n) || { etiqueta: "Sin nivel" }).etiqueta;

/** Los grupos de la Práctica guiada (guiada-series.js). Una entrada `g:<grupo>` del paquete vale por todas las series de ese grupo. */
export const GRUPOS_GUIADA = [["escalas", "Escalas"], ["grados", "Grados de la escala"], ["arpegios", "Arpegios"], ["acordes", "Acordes con las dos manos"], ["lineas", "Líneas del teclado"]];

/** El paquete de cada nivel si el administrador todavía no armó otro. `series: []` = todas.
 *  niveles-2 (11-dic-2026, Mauro: «la aplicación para alumnos es la versión más simplificada… los ejercicios que ha estado desarrollando Mariano… siguen
 *  en etapas de desarrollo»): ningún nivel trae de base una herramienta en desarrollo (todo el catálogo lo está: `EN_DESARROLLO` de roles.js); los
 *  niveles se distinguen por los EJERCICIOS de la Práctica guiada. Lo demás lo suma el administrador en Niveles o el profesor a cada alumno. */
export const PAQUETES_BASE = {
  inicial: { extras: [], series: ["g:lineas", "esc-mayor", "esc-crom", "arp-M-none"] },
  intermedio: { extras: [], series: ["g:lineas", "g:escalas", "g:grados", "g:arpegios"] },
  avanzado: { extras: [], series: [] },
};

const limpiarSeries = (l) => [...new Set((Array.isArray(l) ? l : []).filter((x) => typeof x === "string" && /^(g:)?[a-zA-Z0-9-]{1,40}$/.test(x)))].slice(0, 60);

/** Los paquetes vigentes: lo guardado en `config/niveles` y, para lo que no esté, el de base. */
export function paquetes(config) {
  const c = config && typeof config === "object" ? config : {};
  const r = {};
  for (const n of IDS_NIVEL) {
    const g = c[n] && typeof c[n] === "object" ? c[n] : null;
    r[n] = g ? { extras: limpiar(g.extras), series: limpiarSeries(g.series) } : { extras: limpiar(PAQUETES_BASE[n].extras), series: [...PAQUETES_BASE[n].series] };
  }
  return r;
}

/** Las herramientas que ve un alumno: las de su nivel + las suyas. */
export function extrasDe(nivel, propias, config) {
  const p = nivelValido(nivel) ? paquetes(config)[nivel].extras : [];
  return limpiar([...p, ...(Array.isArray(propias) ? propias : [])]);
}
/** Las series de la Práctica guiada que se le ofrecen: null = todas (sin nivel, o un paquete con la lista vacía). */
export function seriesDe(nivel, config) {
  if (!nivelValido(nivel)) return null;
  const s = paquetes(config)[nivel].series;
  return s.length ? s : null;
}
/** ¿Esta serie ({id, grupo}) entra en la lista? Las series de las tareas del profesor entran siempre. */
export const serieVale = (lista, serie) => !lista || !serie || String(serie.id).startsWith("tarea-") || lista.includes(serie.id) || lista.includes("g:" + serie.grupo);

/** El documento `config/niveles` que escribe el administrador. */
export function docNiveles(paq, yo, ahora) {
  const d = { por: yo.id, en: ahora };
  for (const n of IDS_NIVEL) d[n] = { extras: limpiar(paq[n] && paq[n].extras), series: limpiarSeries(paq[n] && paq[n].series) };
  return d;
}

/** El límite de un profesor (de su documento `habilitaciones/{uid}`): null = sin límite. */
export const limiteDe = (doc) => (doc && Array.isArray(doc.extras) ? limpiar(doc.extras) : null);
/** ¿Puede el profesor dejar `extras` directo? Sí, si todo lo que queda está en su límite o el alumno ya lo tenía (no se le saca lo que dio el administrador). */
export function dentroDelLimite(limite, antes, extras) {
  if (!limite) return true;
  const ok = new Set([...limite, ...limpiar(antes)]);
  if (ok.has("entrenador")) ["forma", "lineas", "notas", "colores", "escalas", "acordes"].forEach((m) => ok.add("entrenador:" + m));   // el Entrenador entero incluye sus seis modos (igual en las reglas)
  return limpiar(extras).every((x) => ok.has(x));
}
