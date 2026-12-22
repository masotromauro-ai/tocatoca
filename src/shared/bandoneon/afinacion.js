// afinacion-1 (10-dic-2026, Mauro): la afinación REAL del bandoneón de cada persona, para escucharlo por el micrófono y seguir la canción en tiempo real.
// Lógica pura (sin pantalla ni micrófono): la usan la calibración (PanelAfinacion.jsx), la escucha (useEscuchaCancion.js) y `preparar` (cancion.js); la prueba es pruebas/afinacion.mjs.
//
// Un bandoneón puede estar desafinado a propósito (el músico lo quiere así) o por un error. La calibración le pide a la persona que toque cada tecla y registra qué suena de verdad:
//   registro = { "<botón>|<fuelle>": { midi: la nota que se oyó (la más cercana), cents: cuánto se aparta de ella (−50…+50) } }
// Con eso hay dos maneras de seguir (Mauro): «ajustar» — las canciones se arman con lo que cada botón suena de verdad (`ajustarContexto`) — o «ignorar» —
// las canciones siguen con las notas de siempre y la escucha acepta como buena la tecla correcta aunque suene distinta (`aceptadas`), sin cambiar las melodías.

export const UMBRAL_CENTS = 25;   // más que esto, respecto de la afinación general del instrumento, la tecla se considera desafinada
export const claveTecla = (id, fuelle) => id + "|" + fuelle;
const limita = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = (x) => Math.round(x * 10) / 10;

/** Un registro leído de donde sea, limpio: sólo entradas con forma de tecla y números creíbles (el almacén es del aparato: nunca se confía). */
export function limpiarRegistro(r) {
  const o = {};
  if (!r || typeof r !== "object") return o;
  for (const [k, v] of Object.entries(r).slice(0, 400)) {
    if (!/^[LR]\d+\|(abre|cierra)$/.test(k) || !v || !Number.isInteger(v.midi) || v.midi < 24 || v.midi > 108) continue;
    o[k] = { midi: v.midi, cents: Number.isFinite(v.cents) ? r1(limita(v.cents, -100, 100)) : 0 };
  }
  return o;
}

/** Las teclas que hay que tocar para calibrar: las de una canción preparada (una vez cada una, en el orden en que aparecen) o todas las de la mano. */
export function objetivosDe(prep) {
  const vistos = new Set(), out = [];
  for (const n of prep.notas) { const k = claveTecla(n.id, n.fuelle); if (!vistos.has(k)) { vistos.add(k); out.push({ id: n.id, fuelle: n.fuelle, midi: n.midi, mano: n.mano, clave: k }); } }
  return out;
}
export function objetivosTodos(ctxAbre, ctxCierra, mano) {
  const out = [];
  for (const ctx of [ctxAbre, ctxCierra]) for (const it of ctx.items[mano]) out.push({ id: it.b.id, fuelle: ctx.fuelle, midi: it.midi, mano, clave: claveTecla(it.b.id, ctx.fuelle) });
  return out;
}

/** Qué se oyó frente a lo que se esperaba. `oidos` = [{midi, cents}] (lo que dice la escucha). → {estado, midi?, cents?}
 *  «ok» (la nota esperada, o la misma en otra octava: las lengüetas duplican la octava), «otra» (suena otra nota), «nada». */
export function juzgar(esperado, oidos) {
  if (!oidos || !oidos.length) return { estado: "nada" };
  const igual = oidos.find((o) => o.midi === esperado) || oidos.find((o) => Math.abs(o.midi - esperado) === 12);
  if (igual) return { estado: "ok", midi: igual.midi, cents: Number.isFinite(igual.cents) ? igual.cents : 0 };
  const o = oidos[0];
  return { estado: "otra", midi: o.midi, cents: Number.isFinite(o.cents) ? o.cents : 0 };
}

/** Lo que dice la calibración: cuántas teclas hay registradas, la afinación general (la mediana de los centésimos: un instrumento entero a 442 Hz no está «desafinado»),
 *  las que se apartan de ella más que UMBRAL_CENTS y las que suenan OTRA nota (más de un semitono de diferencia con la esperada). */
export function resumen(registro, objetivos) {
  const reg = registro || {}, hechas = objetivos.filter((o) => reg[o.clave]);
  const cs = hechas.filter((o) => reg[o.clave].midi === o.midi).map((o) => reg[o.clave].cents).sort((a, b) => a - b);
  const general = cs.length ? (cs.length % 2 ? cs[(cs.length - 1) / 2] : (cs[cs.length / 2 - 1] + cs[cs.length / 2]) / 2) : 0;
  const otras = hechas.filter((o) => reg[o.clave].midi !== o.midi), mismas = hechas.filter((o) => reg[o.clave].midi === o.midi);
  const flojas = mismas.filter((o) => Math.abs(reg[o.clave].cents - general) > UMBRAL_CENTS);
  return { total: objetivos.length, registradas: hechas.length, general: r1(general), otras, flojas, afinado: !otras.length && !flojas.length && Math.abs(general) <= UMBRAL_CENTS };
}

/** afinacion-2: la afinación general de lo registrado, en centésimas CONTRA 440 (la mediana de las teclas que suenan su nota), o null si hay menos de `minimo`. Con `refDeCents` (referencia.js) da el La del bandoneón. */
export function generalDe(registro, minimo = 3) {
  const cs = Object.values(registro || {}).filter((v) => v && Number.isFinite(v.cents)).map((v) => v.cents).sort((a, b) => a - b);
  if (cs.length < minimo) return null;
  const m = cs.length % 2 ? cs[(cs.length - 1) / 2] : (cs[cs.length / 2 - 1] + cs[cs.length / 2]) / 2;
  return Math.round(m * 10) / 10;
}

/** Las notas (midi) que la escucha acepta como «tocó esta tecla»: la de la partitura y, si la tecla está registrada, la que se oyó cuando se la calibró. */
export function aceptadas(registro, id, fuelle, teorica) {
  const r = registro && registro[claveTecla(id, fuelle)];
  return r && r.midi !== teorica ? [teorica, r.midi] : [teorica];
}
/** ¿La nota oída vale para una tecla que acepta estas notas? (misma nota o la octava de arriba o de abajo) */
export const vale = (acepta, oido) => acepta.some((m) => oido === m || Math.abs(oido - m) === 12);

/** calib-2 (14-dic-2026): qué teclas de esa mano «suenan» la nota oída, en un contexto (ya ajustado con lo registrado): primero las de esa nota exacta y, si no hay,
 *  las de su octava (las lengüetas duplican la octava). Es lo que se ilumina mientras se calibra o se prueba el teclado. */
export function teclasQueSuenan(ctx, mano, midi) {
  if (!ctx || !Number.isInteger(midi)) return [];
  const pm = ctx.porMidi[mano];
  return pm.get(midi) || pm.get(midi - 12) || pm.get(midi + 12) || [];
}

/** «Ajustar las canciones a mi bandoneón»: un contexto (guiada.js `contexto`) con cada tecla registrada sonando lo que de verdad suena. Devuelve uno nuevo; no toca el de afuera. */
export function ajustarContexto(ctx, registro) {
  if (!registro || !Object.keys(registro).length) return ctx;
  const items = {}, porMidi = { L: new Map(), R: new Map() };
  for (const h of ["L", "R"]) {
    items[h] = ctx.items[h].map((it) => { const r = registro[claveTecla(it.b.id, ctx.fuelle)]; return r && r.midi !== it.midi ? { ...it, midi: r.midi } : it; });
    for (const i of items[h]) { const l = porMidi[h].get(i.midi) || []; l.push(i.b.id); porMidi[h].set(i.midi, l); }
  }
  return { ...ctx, items, porMidi };
}
