// Escala y acordes (estudio-1, 22-dic-2026, pedido de Mariano: «practicar una escala en mano derecha y en mano izquierda que me ponga los acordes que van
// en esa escala, en todas las tonalidades, y viceversa… y que se mueva, con el mismo tiempo»). Una mano toca la escala y la otra los acordes que salen de ella.
// Lógica pura (sin pantalla): la usan el panel «Escala y acordes» de la pestaña Bandoneón y las series del mismo nombre de la Práctica guiada.
// Banco: pruebas/estudio.mjs. Los botones del acorde los elige `sugerirVoicing` (las reglas del profesor: izquierda = marcato; derecha = todo el acorde).

import { buildScale, nombreLat, noteIdx } from "../teoria/notas.js";
import { GRADO_LABEL } from "../teoria/etiquetas.js";
import { ESC_ENT, rutaEscala } from "./camino.js";
import { ACORDE_INI } from "./acordes-base.js";
import { calcAcorde, sugerirVoicing } from "./acorde.js";
import { RAICES_MAYOR, RAICES_MENOR, ejercicioEscala, ejercicioTodo, itemDe, nombreMano, nota } from "./guiada.js";

export const TIPOS_ESTUDIO = ["mayor", "menor", "menorA", "menorM", "pentaM", "pentam"];
export const FORMAS = [["nota", "Un acorde en cada nota"], ["vuelta", "Una escala sobre cada acorde"]];
/** Los dos estudios del panel, separados (25-dic-2026): cada uno con sus escalas. */
export const ESTUDIOS = [["acordes", "Escalas con acordes", TIPOS_ESTUDIO.slice(0, 4)], ["penta", "Pentatónicas", TIPOS_ESTUDIO.slice(4)]];
/** Las pentatónicas van SÓLO como escala, sin acordes (Mariano, 22-dic-2026: «sólo como escala, no hace falta que las armonicemos»). */
export const soloEscala = (tipo) => tipo === "pentaM" || tipo === "pentam";
const ROM = ["I", "II", "III", "IV", "V", "VI", "VII"];
const def = (id) => ESC_ENT.find((e) => e.id === id) || ESC_ENT[0];
export const otraMano = (m) => (m === "L" ? "R" : "L");

/** Las doce tonalidades, por el círculo de quintas, en el orden en que se recorren. */
export const raicesDe = (tipo) => (tipo === "mayor" || tipo === "pentaM" ? RAICES_MAYOR : RAICES_MENOR);
/** La tonalidad que sigue (después de la última vuelve a la primera). */
export const siguienteRaiz = (tipo, root) => { const l = raicesDe(tipo); return l[(l.findIndex((r) => noteIdx(r) === noteIdx(root)) + 1) % l.length]; };
/** La misma nota con el nombre que se usa en ese tipo de escala (Db en mayor es C# en menor). */
export const raizEn = (tipo, root) => raicesDe(tipo).find((r) => noteIdx(r) === noteIdx(root)) || raicesDe(tipo)[0];

/** Los acordes de la escala: uno por cada nota suya, armado por terceras con las notas de la escala. sept: con la séptima. */
export function acordesDeEscala(tipo, root, sept = false) {
  if (soloEscala(tipo)) return [];
  const m = def(tipo).ivs, nom = buildScale(root, m);
  return m.map((_, g) => {
    const d = (k) => (m[(g + k) % 7] - m[g] + 12) % 12, t = d(2), q = d(4), s = d(6);
    const base = q === 6 ? "dim" : q === 8 ? "aug" : t === 3 ? "m" : "M";
    const s7 = !sept ? "none" : s === 9 ? "bb7" : s === 10 ? "b7" : "M7";
    const cola = !sept ? (base === "dim" ? "°" : base === "aug" ? "+" : "") : base === "dim" ? (s === 9 ? "°7" : "ø7") : (base === "aug" ? "+" : "") + (s === 11 ? "△7" : "7");
    return { grado: g + 1, romano: (t === 3 ? ROM[g].toLowerCase() : ROM[g]) + cola, nombre: nombreLat(nom[g]) + (base === "m" ? "m" : "") + cola, ac: { root: nom[g], base, sept: s7 } };
  });
}

// Los botones de un acorde con UNA mano
function notasAcorde(ctx, mano, ac) {
  const A = calcAcorde({ ...ACORDE_INI, ...ac }, false);
  const v = sugerirVoicing({ izq: ctx.items.L, der: ctx.items.R }, A.tones, { mano: mano === "L" ? "izq" : "der", forma: "cerrada", inv: 0 });
  if (!v.notas.length || v.faltan.length) return null;
  const ns = v.notas.map((n) => { const it = itemDe(ctx, mano, n.b); return it && nota(ctx, mano, it, { rot: n.lab, sub: n.nombre + n.oct }); });
  return ns.some((x) => !x) ? null : ns;
}

// La escala recorrida desde uno de sus grados (el modo de ese acorde), en el lugar del teclado más cercano a `cerca`
function modoDesde(ctx, mano, ivs, nom, k, dir, cerca) {
  const n = ivs.length, rot = ivs.map((_, i) => (ivs[(k + i) % n] - ivs[k] + 12) % 12), pc = noteIdx(nom[k]);
  const cuantos = rutaEscala(ctx.btns[mano], ctx.fuelle, pc, rot, dir, 0).tonics.length;
  let mejor = null;
  for (let i = 0; i < cuantos; i++) {
    const r = rutaEscala(ctx.btns[mano], ctx.fuelle, pc, rot, dir, i);
    if (r.missing.length || r.route.length !== n + 1) continue;
    const m = r.route[0].item.midi, d = cerca === null ? (dir === "baja" ? -m : m) : Math.abs(m - cerca);
    if (!mejor || d < mejor.d) mejor = { d, r };
  }
  return mejor && mejor.r.route.map((p) => { const g = (k + p.deg) % n; return nota(ctx, mano, p.item, { rot: GRADO_LABEL[ivs[g]], sub: nombreLat(nom[g]) + p.item.oct }); });
}

/** Un estudio en una tonalidad. `mano` es la que toca la ESCALA; la otra toca los acordes.
 *  forma "nota": en cada nota de la escala, el acorde de ese grado. forma "vuelta": un acorde por vez, sostenido, y arriba la escala entera desde ese grado.
 *  Una pentatónica no lleva acordes: cada paso es su nota (acorde vacío, romano = el grado). `todo`: recorre todo el teclado en vez de una octava (sólo las pentatónicas).
 *  pasos: [{ esc: nota, acorde: [notas], ataca (el acorde se toca en este paso; si no, viene sostenido), romano, nombre }]. null si el teclado no lo tiene entero. */
export function estudio(ctx, { tipo = "mayor", root = "C", mano = "R", dir = "sube", sept = false, forma = "nota", todo = false } = {}) {
  const om = otraMano(mano), n = def(tipo).ivs.length, pasos = [];
  if (soloEscala(tipo)) {
    const e = (todo ? ejercicioTodo : ejercicioEscala)(ctx, { tipo, root, mano, dir });
    return e && { id: ["est", tipo, root, mano, dir, ...(todo ? ["todo"] : [])].join("-"), tipo, root, mano, dir, forma: "nota", fuelle: ctx.fuelle, pasos: e.pasos.map(({ notas: [esc] }) => ({ esc, acorde: [], romano: esc.rot, nombre: esc.sub, ataca: true })) };
  }
  const armados = new Map();
  const acordeDe = (t, pc) => {
    const l = acordesDeEscala(t, root, sept), c = l.find((x) => noteIdx(x.ac.root) === pc), k = t + pc;
    if (!armados.has(k)) armados.set(k, notasAcorde(ctx, om, c.ac));
    return armados.get(k) && { acorde: armados.get(k), romano: c.romano, nombre: c.nombre };
  };
  if (forma === "vuelta") {
    const ivs = def(tipo).ivs, nom = buildScale(root, ivs);
    let cerca = null;
    for (let j = 0; j <= n; j++) {
      const k = j % n, sentido = dir === "ida" ? (j % 2 ? "baja" : "sube") : dir;   // «sube y baja»: un acorde subiendo y el siguiente bajando
      const a = acordeDe(tipo, noteIdx(nom[k])), r = a && modoDesde(ctx, mano, ivs, nom, k, sentido, cerca);
      if (!r) return null;
      cerca = r[dir === "ida" ? r.length - 1 : 0].midi;
      r.forEach((esc, i) => pasos.push({ esc, ...a, ataca: i === 0 }));
    }
  } else {
    const e = ejercicioEscala(ctx, { tipo, root, mano, dir });
    if (!e) return null;
    for (let i = 0; i < e.pasos.length; i++) {   // la melódica baja como la natural: también sus acordes
      const esc = e.pasos[i].notas[0], a = acordeDe(tipo === "menorM" && (dir === "baja" || i > n) ? "menor" : tipo, esc.midi % 12);
      if (!a) return null;
      pasos.push({ esc, ...a, ataca: true });
    }
  }
  return { id: ["est", tipo, sept ? "7" : "3", forma, root, mano, dir].join("-"), tipo, root, mano, dir, forma, fuelle: ctx.fuelle, pasos };
}

/** Lo que dura cada paso, en tiempos (la negra vale 1): la figura elegida; la última nota de cada acorde o de la vuelta completa el compás, para que el metrónomo no se corra. */
export function duraciones(est, figura) {
  const compas = figura < 0.5 ? 2 : 4, d = est.pasos.map(() => figura);
  const cerrar = (ini, fin) => { const largo = (fin - ini) * figura; d[fin - 1] += (compas - (largo % compas)) % compas; };
  if (est.forma === "vuelta") { let ini = 0; est.pasos.forEach((p, i) => { if (i && p.ataca) { cerrar(ini, i); ini = i; } }); cerrar(ini, est.pasos.length); } else cerrar(0, est.pasos.length);
  return d;
}
/** Cuánto suena el acorde del paso i: hasta el próximo acorde. */
export const sostenido = (est, dur, i) => { let s = dur[i]; for (let k = i + 1; k < est.pasos.length && !est.pasos[k].ataca; k++) s += dur[k]; return s; };

/** Lo que se enciende en el teclado en el paso i: `ids` (el recorrido de la escala con sus grados y el acorde de ahora) y `ahora` (la nota de la escala que toca). */
export function encendidos(est, i) {
  const p = est.pasos[Math.min(i, est.pasos.length - 1)], ids = {};
  let ini = 0, fin = est.pasos.length;   // en «vuelta», sólo el recorrido de este acorde
  if (est.forma === "vuelta") { ini = est.pasos.indexOf(p); while (!est.pasos[ini].ataca) ini--; fin = ini + 1; while (fin < est.pasos.length && !est.pasos[fin].ataca) fin++; }
  est.pasos.slice(ini, fin).forEach((x) => { ids[x.esc.id] = x.esc.rot; });
  p.acorde.forEach((x) => { ids[x.id] = x.rot; });
  return { ids, ahora: { [p.esc.id]: p.esc.rot } };
}

/** El mismo estudio (un acorde en cada nota) como ejercicio de la Práctica guiada: cada paso son la nota y su acorde, juntos, y espera a que se toquen. */
export function ejercicioEstudio(ctx, o) {
  const e = estudio(ctx, { ...o, forma: "nota" });
  return e && { id: e.id, titulo: `Escala ${def(o.tipo).nombre.toLowerCase()} de ${nombreLat(o.root)} y sus acordes`, detalle: `Escala con la mano ${nombreMano[o.mano]}, acordes con la ${nombreMano[otraMano(o.mano)]}`, mano: "LR", fuelle: ctx.fuelle,
    pasos: e.pasos.map((p) => ({ titulo: `${p.romano} · ${p.nombre}`, notas: [p.esc, ...p.acorde] })) };
}
