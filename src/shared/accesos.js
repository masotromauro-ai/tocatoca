// accesos-1 (26-dic-2026, Mauro: «tildando una lista de las disponibles… por el paquete de todos los alumnos, o… intermedio, principiantes o avanzados… y cada alumno en particular, cuando lo
// abre, le tiene que poder complementar y tildar las partes ordenadas por sección»). LA lista de lo que puede tener un alumno, por sección, y la cuenta de lo tildado a lo que se guarda.
// Lógica pura: recibe `N` (public/cuenta/niveles.js) y `H` (habilitaciones.js). Banco: pruebas/accesos.mjs. La dibuja features/habilitaciones/ListaAccesos.jsx.
// Una HOJA es lo que se tilda: una básica («cancion»), una herramienta («teoria»), un modo del Entrenador («entrenador:notas») o un ejercicio de la Práctica guiada («esc-mayor»).
import { GRUPOS, PESTANAS } from "./catalogo.js";
import { catalogo } from "./bandoneon/guiada-series.js";

export const SERIES = catalogo().filter((s) => s.grupo !== "profesor");

/** Las secciones de la app: [{id, titulo, texto, color, filas}]. Una fila es una hoja {id, titulo, texto} o un grupo {id, titulo, texto, hojas}. */
export function secciones(H, N) {
  const guiada = { id: "guiada", titulo: PESTANAS.guiada.label, texto: PESTANAS.guiada.texto, color: GRUPOS[0].color,
    filas: N.GRUPOS_GUIADA.map(([g, titulo]) => ({ id: "g:" + g, titulo, texto: "", hojas: SERIES.filter((s) => s.grupo === g).map((s) => ({ id: s.id, titulo: s.titulo, texto: "" })) })) };
  const fila = (id) => {
    const c = H.CATALOGO.find((x) => x.id === id);
    if (id === "entrenador") return { id, titulo: c.etiqueta, texto: c.texto, hojas: H.MODOS_ENTRENADOR.map((m) => ({ id: H.idModo(m.id), titulo: m.etiqueta, texto: m.texto })) };
    return c ? { id, titulo: c.etiqueta, texto: c.texto } : N.BASICAS.includes(id) ? { id, titulo: PESTANAS[id].label, texto: PESTANAS[id].texto } : null;
  };
  return [guiada, ...GRUPOS.map((g) => ({ id: g.id, titulo: g.titulo, texto: g.texto, color: g.color, filas: g.tabs.map(fila).filter(Boolean) })).filter((s) => s.filas.length)];
}
export const hojasDe = (x) => (x.filas ? x.filas.flatMap(hojasDe) : x.hojas ? x.hojas.map((h) => h.id) : [x.id]);
export const todasLasHojas = (H, N) => secciones(H, N).flatMap(hojasDe);

/** Lo que VE un alumno con ese nivel y ese ajuste ({extras, series, sacar}), como conjunto de hojas. Sin ajuste, lo que trae el nivel. */
export function tildadas(H, N, nivel, cfg, { extras = [], series = [], sacar = [] } = {}) {
  const herr = N.extrasDe(nivel, extras, cfg, sacar), lista = N.seriesDe(nivel, cfg, series, sacar), ocultas = N.ocultasDe(nivel, cfg, series, sacar), sid = new Set(SERIES.filter((s) => N.serieVale(lista, s)).map((s) => s.id));
  return new Set(todasLasHojas(H, N).filter((id) => (N.BASICAS.includes(id) ? !ocultas.includes(id) : sid.has(id) || H.estaOn(herr, id))));
}

const herramientas = (H, N, v) => H.limpiar([...v].filter((id) => !N.BASICAS.includes(id)));
/** De lo tildado a `config/niveles`: {extras, series, sacar}. «Todas» las series, menos las optativas, se guarda como [] (lo que se sume después entra solo); un grupo entero, como «g:<grupo>». */
export function aPaquete(H, N, v) {
  const comunes = SERIES.every((s) => v.has(s.id) === !N.OPTATIVOS.includes(s.grupo)), series = [];
  if (!comunes) for (const [g] of N.GRUPOS_GUIADA) { const de = SERIES.filter((s) => s.grupo === g), si = de.filter((s) => v.has(s.id)); series.push(...(si.length === de.length ? ["g:" + g] : si.map((s) => s.id))); }
  return { extras: herramientas(H, N, v), series, sacar: N.BASICAS.filter((b) => !v.has(b)) };
}
/** De lo tildado para UN alumno a lo que se guarda de él: sólo la diferencia con su nivel. `tenia`: las herramientas que ya tenía a su nombre (no se pierden si el nivel también las trae). */
export function aAlumno(H, N, nivel, cfg, v, tenia = []) {
  const base = tildadas(H, N, nivel, cfg), P = N.paquetes(cfg)[N.nivelEfectivo(nivel)].extras, T = herramientas(H, N, v), series = [], sacar = [];
  for (const b of N.BASICAS) if (v.has(b) !== base.has(b)) (v.has(b) ? series : sacar).push(b);
  for (const [g] of N.GRUPOS_GUIADA) {
    const de = SERIES.filter((s) => s.grupo === g), mas = de.filter((s) => v.has(s.id) && !base.has(s.id)), menos = de.filter((s) => !v.has(s.id) && base.has(s.id));
    if (mas.length) series.push(...(de.every((s) => v.has(s.id)) ? ["g:" + g] : mas.map((s) => s.id)));
    if (menos.length) sacar.push(...(de.every((s) => !v.has(s.id)) ? ["g:" + g] : menos.map((s) => s.id)));
  }
  const modos = H.MODOS.map(H.idModo);
  for (const id of P) {
    if (id !== "entrenador") { if (!H.estaOn(T, id)) sacar.push(id); continue; }
    const faltan = modos.filter((m) => !H.estaOn(T, m));
    sacar.push(...(faltan.length === modos.length ? ["entrenador"] : faltan));
  }
  return { extras: T.filter((x) => tenia.includes(x) || !H.estaOn(P, x)), series, sacar };
}
export const mismas = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
/** Tilda o destilda varias hojas. */
export function poner(v, ids, on) { const r = new Set(v); for (const id of ids) if (on) r.add(id); else r.delete(id); return r; }
/** true (todas), false (ninguna) o "parte". */
export const estadoDe = (ids, on) => { const e = ids.map(on); return e.every((x) => x === true) ? true : e.every((x) => x === false) ? false : "parte"; };
