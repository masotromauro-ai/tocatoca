// Ejercicios guiados: cada ejercicio del sitio convertido en PASOS. Un paso es lo que la pantalla ilumina de una vez
// (un botón; en un acorde, varios) y espera a que la persona toque antes de mostrar el siguiente. Lógica pura (sin pantalla):
// la usa la Práctica guiada y la prueba `pruebas/guiada.mjs`. Las series (qué ejercicios hay) están en `guiada-series.js`.
//
// Una nota de un paso: {id, mano:"L"|"R", midi, oks:[botones que valen], rot, sub, dedo?}
//   id   el botón que se ilumina · oks los botones que suenan igual en esa mano (valen todos, como en «Practicar» del Entrenador;
//   en las líneas del teclado vale sólo el botón exacto) · rot lo grande que se escribe encima (grado, intervalo, número)
//   · sub la nota con su octava · dedo la digitación que dio el profesor, si la hay.
// Un ejercicio: {id, titulo, detalle, mano, fuelle, pasos:[{notas:[…], titulo?}]}

import { CHROMATIC, buildScale, nombreLat, noteIdx } from "../teoria/notas.js";
import { CROM_SIMPLE, GRADO_LABEL } from "../teoria/etiquetas.js";
import { ESC_ENT, rutaEscala } from "./camino.js";
import { itemsMano } from "./tablas.js";

export const RAICES_MAYOR = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];   // por quintas
export const RAICES_MENOR = ["A", "E", "B", "F#", "C#", "G#", "Eb", "Bb", "F", "C", "G", "D"];
export const nombreMano = { L: "izquierda", R: "derecha" };

// Los botones de las dos manos con su altura real para un fuelle
export function contexto(leftBtns, rightBtns, fuelle) {
  const items = { L: itemsMano(leftBtns, fuelle), R: itemsMano(rightBtns, fuelle) };
  const porMidi = { L: new Map(), R: new Map() };
  for (const h of ["L", "R"]) for (const i of items[h]) { const l = porMidi[h].get(i.midi) || []; l.push(i.b.id); porMidi[h].set(i.midi, l); }
  return { btns: { L: leftBtns, R: rightBtns }, items, porMidi, fuelle };
}

export const nombreOct = (it) => CROM_SIMPLE[CHROMATIC[it.pc]] + it.oct;

// Una nota de un paso a partir de un botón (item de itemsMano)
export function nota(ctx, mano, it, extra = {}) {
  const { exacta, ...resto } = extra;
  return { id: it.b.id, mano, midi: it.midi, oks: exacta ? [it.b.id] : (ctx.porMidi[mano].get(it.midi) || [it.b.id]), rot: "", sub: nombreOct(it), ...resto };
}

// El botón de un id en esa mano (o null si el teclado no lo tiene)
export const itemDe = (ctx, mano, id) => ctx.items[mano].find((i) => i.b.id === id) || null;

// ─── Escalas ───
const escDef = (id) => ESC_ENT.find((e) => e.id === id) || ESC_ENT[0];

// dir: "sube" · "baja" · "ida" (sube y vuelve a bajar). Devuelve null si la mano no puede tocarla entera con este fuelle.
export function ejercicioEscala(ctx, { tipo, root, mano, dir }) {
  const btns = ctx.btns[mano], def = escDef(tipo), rootPc = noteIdx(root), n = def.ivs.length;
  const ivsBaja = tipo === "menorM" ? escDef("menor").ivs : def.ivs;   // la melódica baja como la natural
  const tramos = [];
  if (dir !== "baja") tramos.push({ r: rutaEscala(btns, ctx.fuelle, rootPc, def.ivs, "sube", -1), ivs: def.ivs, nom: buildScale(root, def.ivs) });
  if (dir !== "sube") {
    let idx = -1;
    if (dir === "ida") {   // la bajada arranca en la última nota de la subida
      const ult = tramos[0].r.route[tramos[0].r.route.length - 1];
      if (!ult) return null;
      idx = rutaEscala(btns, ctx.fuelle, rootPc, ivsBaja, "baja", -1).tonics.findIndex((t) => t.midi === ult.item.midi);
      if (idx < 0) return null;
    }
    tramos.push({ r: rutaEscala(btns, ctx.fuelle, rootPc, ivsBaja, "baja", idx), ivs: ivsBaja, nom: buildScale(root, ivsBaja) });
  }
  if (tramos.some((t) => t.r.missing.length || t.r.route.length !== n + 1)) return null;
  const crudos = [];
  tramos.forEach((t, k) => t.r.route.forEach((p, i) => { if (k && !i) return; crudos.push({ it: p.item, deg: p.deg, ivs: t.ivs, nom: t.nom }); }));   // la bajada no repite la nota de arriba
  const toniMidis = crudos.filter((c) => c.deg === 0).map((c) => c.it.midi), arriba = Math.max(...toniMidis), abajo = Math.min(...toniMidis);
  const pasos = crudos.map((c) => ({ notas: [nota(ctx, mano, c.it, {
    rot: c.deg === 0 && arriba > abajo && c.it.midi === arriba ? "8" : GRADO_LABEL[c.ivs[c.deg]],
    sub: nombreLat(c.nom[c.deg]) + c.it.oct })] }));
  const sentido = dir === "baja" ? "baja" : dir === "ida" ? "sube y baja" : "sube";
  return { id: ["esc", tipo, root, mano, dir].join("-"), titulo: `Escala ${def.nombre.toLowerCase()} de ${nombreLat(root)}`, detalle: `Mano ${nombreMano[mano]}, ${sentido}`, mano, fuelle: ctx.fuelle, pasos };
}

/** Todas las notas de la escala que esa mano tiene con este fuelle, seguidas y sin huecos, de la más grave a la más aguda (Mariano, 25-dic-2026: «que muestre todas las octavas de la pentatónica»).
 *  Al teclado le faltan notas sólo cerca de las puntas: se toma el tramo más largo que no se saltea ninguna. No hace falta que empiece en la tónica; una nota en dos botones usa el más cercano al anterior. */
export function ejercicioTodo(ctx, { tipo, root, mano, dir }) {
  const def = escDef(tipo), rootPc = noteIdx(root), nom = buildScale(root, def.ivs), midis = ctx.items[mano].map((i) => i.midi), tramos = [[]];
  for (let m = Math.min(...midis); m <= Math.max(...midis); m++) {
    const deg = def.ivs.indexOf((m - rootPc + 120) % 12);
    if (deg < 0) continue;
    if (midis.includes(m)) tramos[tramos.length - 1].push({ m, deg }); else tramos.push([]);
  }
  const tramo = tramos.reduce((a, b) => (b.length > a.length ? b : a)), lejos = (a, b) => Math.hypot(a.b.x - b.b.x, a.b.y - b.b.y);
  if (tramo.length <= def.ivs.length) return null;
  let antes = null;
  const sube = tramo.map(({ m, deg }) => {
    const it = ctx.items[mano].filter((i) => i.midi === m).reduce((a, b) => (antes && lejos(antes, b) < lejos(antes, a) ? b : a)); antes = it;
    return { notas: [nota(ctx, mano, it, { rot: GRADO_LABEL[def.ivs[deg]], sub: nombreLat(nom[deg]) + it.oct })] };
  });
  const pasos = dir === "baja" ? [...sube].reverse() : dir === "ida" ? [...sube, ...sube.slice(0, -1).reverse()] : sube;
  return { id: ["todo", tipo, root, mano, dir].join("-"), titulo: `Escala ${def.nombre.toLowerCase()} de ${nombreLat(root)}, todo el teclado`, detalle: `Mano ${nombreMano[mano]}, ${dir === "baja" ? "baja" : dir === "ida" ? "sube y baja" : "sube"}`, mano, fuelle: ctx.fuelle, pasos };
}

// ─── Grados ───
// Patrones sobre los grados de la escala (1 a 8; el 8 es la octava). Se tocan en cualquier escala de siete notas.
export const PATRONES = [
  { id: "todos", nombre: "Tónica y cada grado", secuencia: [1, 2, 1, 3, 1, 4, 1, 5, 1, 6, 1, 7, 1, 8] },
  { id: "terceras", nombre: "Saltos de tercera", secuencia: [1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6, 8] },
  { id: "cuartas", nombre: "Saltos de cuarta", secuencia: [1, 4, 2, 5, 3, 6, 4, 7, 5, 8] },
  { id: "quintas", nombre: "Saltos de quinta", secuencia: [1, 5, 2, 6, 3, 7, 4, 8] },
  { id: "triada", nombre: "Tríada: 1 · 3 · 5 · 8 y de vuelta", secuencia: [1, 3, 5, 8, 5, 3, 1] },
  { id: "detres", nombre: "De a tres grados", secuencia: [1, 2, 3, 2, 3, 4, 3, 4, 5, 4, 5, 6, 5, 6, 7, 6, 7, 8] },
];

export function ejercicioGrados(ctx, { tipo, root, mano, patron }) {
  const base = ejercicioEscala(ctx, { tipo, root, mano, dir: "sube" }), p = PATRONES.find((x) => x.id === patron);
  if (!base || !p) return null;
  const pasos = p.secuencia.map((g) => ({ notas: base.pasos[g - 1].notas.map((x) => ({ ...x, rot: x.rot })) }));
  return { ...base, id: ["gra", patron, tipo, root, mano].join("-"), titulo: `${p.nombre}, en ${nombreLat(root)} ${tipo === "mayor" ? "mayor" : "menor"}`, detalle: `Mano ${nombreMano[mano]}`, pasos };
}

// ─── Cómo avanza un ejercicio ───
export const estadoInicial = () => ({ paso: 0, hechas: [], errores: 0, aciertos: 0, fin: false });

// Un toque en el botón «id». Devuelve el estado nuevo y qué pasó: "bien" (pasó al siguiente paso), "parcial" (falta alguna nota del acorde),
// "mal" (no era) o "fin" (era el último). Dentro de un paso con varias notas vale cualquier orden.
export function tocar(ej, st, id) {
  if (st.fin) return { st, res: "fin" };
  const paso = ej.pasos[st.paso];
  const k = paso.notas.findIndex((n, i) => !st.hechas.includes(i) && n.oks.includes(id));
  if (k < 0) return { st: { ...st, errores: st.errores + 1 }, res: "mal" };
  const hechas = [...st.hechas, k];
  if (hechas.length < paso.notas.length) return { st: { ...st, hechas }, res: "parcial" };
  const sig = st.paso + 1, fin = sig >= ej.pasos.length;
  return { st: { ...st, paso: sig, hechas: [], aciertos: st.aciertos + 1, fin }, res: fin ? "fin" : "bien" };
}

// Qué se ilumina ahora: los botones que faltan tocar del paso actual y los que ya se tocaron de ese mismo paso (acordes)
export function luces(ej, st) {
  if (st.fin || !ej.pasos[st.paso]) return { pide: [], hechas: [] };
  const ns = ej.pasos[st.paso].notas;
  return { pide: ns.filter((_, i) => !st.hechas.includes(i)), hechas: st.hechas.map((i) => ns[i]) };
}
