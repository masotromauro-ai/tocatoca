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
   Un alumno sin nivel (las cuentas de antes del 10-dic) cuenta como PRINCIPIANTE (simple-1, 21-dic-2026, Mauro: «pasemos a la versión simplificada para
   todos los alumnos»): todos arrancan simples y se les suma lo que haga falta.
   4. (simple-1) El AJUSTE de cada alumno (`habilitaciones/{uid}.series` y `.sacar`): ejercicios que se le AGREGAN y cosas (ejercicios o herramientas) que se le
      QUITAN de lo que trae su nivel. Es la única capa que resta, y sólo para ese alumno.

   El PROFESOR: el administrador puede ponerle un LÍMITE (`habilitaciones/{uid del profesor}`: las herramientas que él usa y puede dar). Sin
   límite, puede todo. Dentro de su límite, el profesor habilita directo a sus alumnos; lo que pide fuera de él queda como pedido para el administrador.
   ═══════════════════════════════════════════════════════════ */
import { limpiar, estaOn, alternar } from "./habilitaciones.js";
export const VERSION = "niveles-6";   // niveles-6 (26-dic-2026, Mauro: «tildando una lista de las disponibles… por la categoría… y cada alumno en particular»): también se quitan y se devuelven Canciones, Colores y Quintas (`sacar` del paquete); las melodías, optativas · niveles-5 (25-dic-2026): las pentatónicas, en su propio grupo (`g:penta`; Intermedio lo trae, como antes) · niveles-4 (22-dic-2026): «Escala y acordes» es optativo · // niveles-3 (21-dic-2026): sin nivel = Principiante; el ajuste por alumno (agregar o quitar) ·   // niveles-2 (11-dic-2026): los paquetes de base no traen herramientas en desarrollo; sólo cambian los ejercicios

export const NIVELES = [
  { id: "inicial", etiqueta: "Principiante", texto: "Recién empiezo o toco hace poco: quiero conocer el teclado y mis primeras canciones." },
  { id: "intermedio", etiqueta: "Intermedio", texto: "Ya toco melodías y escalas: quiero ordenar el teclado y sumar teoría." },
  { id: "avanzado", etiqueta: "Avanzado", texto: "Toco con soltura: quiero todas las herramientas, la armonía y los acordes." },
];
export const IDS_NIVEL = NIVELES.map((n) => n.id);
export const nivelValido = (n) => IDS_NIVEL.includes(n);
/** simple-1: el nivel con el que se calcula lo que ve un alumno; sin nivel (o uno que no existe) es Principiante. */
export const nivelEfectivo = (n) => (nivelValido(n) ? n : "inicial");
export const etiquetaNivel = (n) => (NIVELES.find((x) => x.id === n) || { etiqueta: "Sin nivel" }).etiqueta;

/** Los grupos de la Práctica guiada (guiada-series.js). Una entrada `g:<grupo>` del paquete vale por todas las series de ese grupo. */
export const GRUPOS_GUIADA = [["escalas", "Escalas"], ["penta", "Pentatónicas"], ["grados", "Grados de la escala"], ["arpegios", "Arpegios"], ["acordes", "Acordes con las dos manos"], ["estudio", "Escala y acordes (avanzado)"], ["melodias", "Melodías"], ["lineas", "Líneas del teclado"]];

/** niveles-4 (22-dic-2026, pedido de Mariano): grupos que NINGÚN alumno recibe con «todas»: hay que prenderlos a propósito, por nivel o a un alumno. */
export const OPTATIVOS = ["estudio", "melodias"];

/** niveles-6: lo que tiene todo alumno salvo que se lo destilden (a un nivel o a él). Práctica guiada, Mis tareas, Mensajes y Calibrar van siempre: sin ellas la app no funciona. */
export const BASICAS = ["cancion", "colors", "circle"];
const limpiarBasicas = (l) => BASICAS.filter((b) => Array.isArray(l) && l.includes(b));

/** El paquete de cada nivel si el administrador todavía no armó otro. `series: []` = todas (menos los OPTATIVOS).
 *  niveles-2 (11-dic-2026, Mauro: «la aplicación para alumnos es la versión más simplificada… los ejercicios que ha estado desarrollando Mariano… siguen
 *  en etapas de desarrollo»): ningún nivel trae de base una herramienta en desarrollo (todo el catálogo lo está: `EN_DESARROLLO` de roles.js); los
 *  niveles se distinguen por los EJERCICIOS de la Práctica guiada. Lo demás lo suma el administrador en Niveles o el profesor a cada alumno. */
export const PAQUETES_BASE = {
  inicial: { extras: [], series: ["g:lineas", "esc-mayor", "esc-crom", "arp-M-none"] },
  intermedio: { extras: [], series: ["g:lineas", "g:escalas", "g:penta", "g:grados", "g:arpegios"] },
  avanzado: { extras: [], series: [] },
};

const limpiarSeries = (l, max = 60) => [...new Set((Array.isArray(l) ? l : []).filter((x) => typeof x === "string" && /^(g:)?[a-zA-Z0-9-]{1,40}$/.test(x)))].slice(0, max);

/** Los paquetes vigentes: lo guardado en `config/niveles` y, para lo que no esté, el de base. */
export function paquetes(config) {
  const c = config && typeof config === "object" ? config : {};
  const r = {};
  for (const n of IDS_NIVEL) {
    const g = c[n] && typeof c[n] === "object" ? c[n] : null;
    r[n] = g ? { extras: limpiar(g.extras), series: limpiarSeries(g.series), sacar: limpiarBasicas(g.sacar) } : { extras: limpiar(PAQUETES_BASE[n].extras), series: [...PAQUETES_BASE[n].series], sacar: [] };
  }
  return r;
}

/** simple-1: la lista del ajuste de un alumno (ids de herramientas, series o `g:<grupo>`), limpia y acotada. */
export const limpiarAjuste = (l) => [...new Set((Array.isArray(l) ? l : []).filter((x) => typeof x === "string" && /^[a-zA-Z0-9:-]{1,40}$/.test(x)))].slice(0, 80);   // admite «entrenador:notas» y «g:lineas»
/** El ajuste de un documento `habilitaciones/{uid}`: lo que se le agrega (`series`) y lo que se le quita (`sacar`). */
export const ajusteDe = (doc) => ({ series: limpiarAjuste(doc && doc.series), sacar: limpiarAjuste(doc && doc.sacar) });

/** Las herramientas que ve un alumno: las de su nivel + las suyas, menos las que le sacaron. */
export function extrasDe(nivel, propias, config, sacar = []) {
  const e = limpiar([...paquetes(config)[nivelEfectivo(nivel)].extras, ...(Array.isArray(propias) ? propias : [])]);
  return sacarHerramientas(e, sacar);
}
/** niveles-6: cuáles de las BÁSICAS no ve este alumno: las que le faltan a su nivel (salvo que a él se las hayan devuelto) y las que le quitaron a él. */
export function ocultasDe(nivel, config, propias = [], sacar = []) {
  const de = paquetes(config)[nivelEfectivo(nivel)].sacar;
  return BASICAS.filter((b) => (sacar || []).includes(b) || (de.includes(b) && !(propias || []).includes(b)));
}
/** Saca de una lista de herramientas las que figuren en `sacar` (sacar «entrenador» saca el Entrenador entero; sacar un modo deja los otros). */
export function sacarHerramientas(extras, sacar) {
  let r = limpiar(extras);
  for (const id of Array.isArray(sacar) ? sacar : []) if (estaOn(r, id)) r = alternar(r, id);
  return r;
}
/** Las series de la Práctica guiada que se le ofrecen, como lista para `serieVale` (null = todas, el equipo). `propias` = ejercicios que se le agregaron; `sacar` = lo que se le quitó.
 *  Una lista con «*» es «todas» menos los grupos OPTATIVOS; «-id» es una exclusión (gana siempre). */
export function seriesDe(nivel, config, propias = [], sacar = []) {
  const base = paquetes(config)[nivelEfectivo(nivel)].series, add = limpiarAjuste(propias), ex = limpiarAjuste(sacar).map((x) => "-" + x);
  return [...new Set([...(base.length ? base : ["*"]), ...add, ...ex])];
}
/** ¿Esta serie ({id, grupo}) entra en la lista? Las series de las tareas del profesor entran siempre. */
export function serieVale(lista, serie) {
  if (!lista || !serie || String(serie.id).startsWith("tarea-")) return true;
  if (lista.includes("-" + serie.id) || lista.includes("-g:" + serie.grupo)) return false;
  return (lista.includes("*") && !OPTATIVOS.includes(serie.grupo)) || lista.includes(serie.id) || lista.includes("g:" + serie.grupo);
}
/** simple-1: de lo que el alumno tiene que VER (un conjunto de ids de series, de `todas`) a lo que hay que guardar: lo que se agrega y lo que se quita respecto de su nivel. */
export function ajusteDeVisibles(nivel, config, visibles, todas) {
  const base = seriesDe(nivel, config), ve = new Set(visibles);
  return {
    series: todas.filter((s) => ve.has(s.id) && !serieVale(base, s)).map((s) => s.id),
    sacar: todas.filter((s) => !ve.has(s.id) && serieVale(base, s)).map((s) => s.id),
  };
}

/** El documento `config/niveles` que escribe el administrador. */
export function docNiveles(paq, yo, ahora) {
  const d = { por: yo.id, en: ahora };
  for (const n of IDS_NIVEL) { const s = limpiarBasicas(paq[n] && paq[n].sacar); d[n] = { extras: limpiar(paq[n] && paq[n].extras), series: limpiarSeries(paq[n] && paq[n].series), ...(s.length ? { sacar: s } : {}) }; }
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
