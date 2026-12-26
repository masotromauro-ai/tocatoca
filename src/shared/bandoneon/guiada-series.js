// Las series de la Práctica guiada: qué ejercicios hay y cómo se arma cada uno con la lógica que ya tiene el sitio
// (escalas y arpegios de `camino.js`, acordes de `acorde.js`, líneas de `lineas.js`, tareas del profesor de la base: `clases/`).
// Una serie es una lista de ejercicios que se tocan uno tras otro: «pasar a la próxima escala» es el siguiente de la serie.
// Lógica pura (sin pantalla). Los ejercicios que una mano no puede tocar enteros con ese fuelle no aparecen.

import { buildScale, nombreLat, noteIdx } from "../teoria/notas.js";
import { GRADO_LABEL } from "../teoria/etiquetas.js";
import { ESC_ENT, caminoArpegio, caminoEscala, octDeMidi } from "./camino.js";
import { ACORDE_INI } from "./acordes-base.js";
import { calcAcorde, sugerirVoicing } from "./acorde.js";
import { lineasDe, LIN_TIPOS } from "./lineas.js";
import { PATRONES, RAICES_MAYOR, RAICES_MENOR, contexto, ejercicioEscala, ejercicioGrados, itemDe, nombreMano, nombreOct, nota } from "./guiada.js";
import { ejercicioMelodia, ejercicioTodo } from "./recorrido.js";
import { ejercicioEstudio, raicesDe, soloEscala } from "./estudio.js";

export const GRUPOS = [["escalas", "Escalas"], ["penta", "Pentatónicas"], ["grados", "Grados"], ["arpegios", "Arpegios"], ["acordes", "Acordes"], ["estudio", "Escala y acordes"], ["melodias", "Melodías"], ["lineas", "Líneas del teclado"], ["profesor", "Tareas del profesor"]];
const escDef = (id) => ESC_ENT.find((e) => e.id === id) || ESC_ENT[0];

// Las octavas que tiene una mano con el fuelle del contexto
const octavasDe = (ctx, mano) => {
  const ms = ctx.items[mano].map((i) => i.midi);
  if (!ms.length) return [];
  const a = octDeMidi(Math.min(...ms)), b = octDeMidi(Math.max(...ms));
  return Array.from({ length: b - a + 1 }, (_, k) => a + k);
};
const completa = (h) => h && h.nodos.length > 0 && !h.faltan.length;

// ─── Un ejercicio de cada clase ───
function dosOctavas(ctx, { tipo, root, mano }) {
  const def = escDef(tipo), n = def.ivs.length;
  for (const oct of octavasDe(ctx, mano)) {
    const h = caminoEscala(ctx.btns.L, ctx.btns.R, ctx.fuelle, noteIdx(root), def.ivs, root, oct, oct, 2, {}).manos[mano];
    if (!completa(h)) continue;
    const pasos = h.nodos.map((nd, k) => ({ notas: [nota(ctx, mano, nd.item, {
      rot: nd.deg === 0 && k > 0 ? String(1 + 7 * k / n) : GRADO_LABEL[def.ivs[nd.deg]], sub: nombreLat(nd.name) + nd.item.oct })] }));
    return { id: ["dos", tipo, root, mano].join("-"), titulo: `Escala ${def.nombre.toLowerCase()} de ${nombreLat(root)}, dos octavas`, detalle: `Mano ${nombreMano[mano]}`, mano, fuelle: ctx.fuelle, pasos };
  }
  return null;
}

function arpegio(ctx, { root, base, sept, mano, nombre }) {
  const A = calcAcorde({ ...ACORDE_INI, root, base, sept }, false);
  for (const oct of octavasDe(ctx, mano)) {
    const h = caminoArpegio(ctx.btns.L, ctx.btns.R, ctx.fuelle, A, 0, oct, oct, 1, {}).manos[mano];
    if (!completa(h)) continue;
    const pasos = h.nodos.map((nd) => ({ notas: [nota(ctx, mano, nd.item, { rot: nd.lab || "", sub: nombreLat(nd.name) + nd.item.oct })] }));
    return { id: ["arp", base, sept, root, mano].join("-"), titulo: `Arpegio ${nombre.replace(/^(may|men)ores/, "$1or")} de ${nombreLat(root)}`, detalle: `Mano ${nombreMano[mano]}, sube una octava`, mano, fuelle: ctx.fuelle, pasos };
  }
  return null;
}

// Un acorde para tocar de una vez: el bajo con la izquierda y las voces con la derecha, como lo sugiere el profesor
function pasoAcorde(ctx, ac, titulo) {
  const A = calcAcorde({ ...ACORDE_INI, ...ac }, false);
  const v = sugerirVoicing({ izq: ctx.items.L, der: ctx.items.R }, A.tones, { mano: "ambas", forma: "cerrada", inv: 0 });
  if (!v.notas.length || v.faltan.length) return null;
  const notas = v.notas.map((n) => { const h = n.mano === "izq" ? "L" : "R", it = itemDe(ctx, h, n.b); return it && nota(ctx, h, it, { rot: n.lab, sub: `${n.nombre}${n.oct}` }); });
  return notas.some((x) => !x) ? null : { titulo: titulo || A.name, notas };
}

function progresion(ctx, { root, modo }) {
  const nom = buildScale(root, escDef(modo === "M" ? "mayor" : "menor").ivs);
  const menor = modo !== "M";
  const lista = [[0, menor ? "m" : "M", "none", menor ? "i" : "I"], [3, menor ? "m" : "M", "none", menor ? "iv" : "IV"], [4, "M", "b7", "V7"], [0, menor ? "m" : "M", "none", menor ? "i" : "I"]];
  const pasos = lista.map(([g, base, sept, rom]) => pasoAcorde(ctx, { root: nom[g], base, sept }, `${rom} · ${nombreLat(nom[g])}`));
  if (pasos.some((p) => !p)) return null;
  return { id: ["acor", modo, root].join("-"), titulo: `${nombreLat(root)} ${menor ? "menor" : "mayor"}: ${lista.map((x) => x[3]).join(" – ")}`, detalle: "Tocá juntos los botones iluminados: el bajo con la izquierda y el acorde con la derecha", mano: "LR", fuelle: ctx.fuelle, pasos };
}

// quintas-1 (22-dic-2026, Mauro: «agregá esa serie»): el círculo de quintas en menor, un acorde de séptima por paso con UNA mano. El recorrido (iv7 – VII7 – III△7 – VI△7 –
// iiø7 – V7 – i7) es de uso común; el último, V7/iv, resuelve en la tonalidad que sigue, por eso la serie baja por quintas (La menor → Re menor → Sol menor…).
// Las voces son las de `sugerirVoicing`; en la izquierda el bajo va en la octava más cercana al anterior.
const QUINTAS = [[3, "m", "b7", "iv7", "m7"], [6, "M", "b7", "VII7", "7"], [2, "M", "M7", "III△7", "△7"], [5, "M", "M7", "VI△7", "△7"], [1, "dim", "b7", "iiø7", "ø7"], [4, "M", "b7", "V7", "7"], [0, "m", "b7", "i7", "m7"], [0, "M", "b7", "V7/iv", "7"]];
const BAJO_TOPE = 40;   // Mi2 como lo escribe la app: más arriba, el bajo se pega al relleno
export const RAICES_QUINTAS = [RAICES_MENOR[0], ...RAICES_MENOR.slice(1).reverse()];

function quintas(ctx, { root, mano }) {
  const nom = buildScale(root, escDef("menor").ivs), items = { izq: ctx.items.L, der: ctx.items.R };
  let bajo = null;
  const pasos = QUINTAS.map(([g, base, sept, rom, cola]) => {
    const tones = calcAcorde({ ...ACORDE_INI, root: nom[g], base, sept }, false).tones, forma = (inv) => sugerirVoicing(items, tones, { mano: mano === "L" ? "izq" : "der", forma: "cerrada", inv });
    let v = forma(0);
    if (!v.notas.length || v.faltan.length) return null;
    if (mano === "L" && bajo !== null) {
      const arriba = (x) => x.notas.filter((n) => n.rol !== "Bajo").map((n) => n.b).join(), grave = (x) => x.notas.find((n) => n.rol === "Bajo").midi;
      const otra = Array.from({ length: v.variantes }, (_, i) => forma(i)).find((x) => grave(x) !== grave(v) && grave(x) <= BAJO_TOPE && x.notas[0].rol === "Bajo" && arriba(x) === arriba(v));   // el bajo, siempre abajo de todo
      if (otra && Math.abs(grave(otra) - bajo) < Math.abs(grave(v) - bajo)) v = otra;
    }
    if (mano === "L") bajo = v.notas.find((n) => n.rol === "Bajo").midi;
    const notas = v.notas.map((n) => { const it = itemDe(ctx, mano, n.b); return it && nota(ctx, mano, it, { rot: n.lab, sub: n.nombre + n.oct }); });
    return notas.some((x) => !x) ? null : { titulo: `${rom} · ${nombreLat(nom[g])}${cola}`, notas };
  });
  return pasos.some((p) => !p) ? null : { id: ["quin", root, mano].join("-"), titulo: `Círculo de quintas en ${nombreLat(root)} menor`, detalle: `Mano ${nombreMano[mano]}: tocá juntos los botones iluminados`, mano, fuelle: ctx.fuelle, pasos };
}

function lineas(ctx, { tipo, mano }) {
  return lineasDe(mano, ctx.btns[mano], tipo, ctx.fuelle).map((l, k) => {
    const its = l.ids.map((id) => itemDe(ctx, mano, id)).filter(Boolean);
    return its.length < 2 ? null : { id: ["lin", tipo, mano, k].join("-"), titulo: l.nombre, detalle: `Mano ${nombreMano[mano]}: ${LIN_TIPOS.find((t) => t[0] === tipo)[1].toLowerCase()}`, mano, fuelle: ctx.fuelle,
      pasos: its.map((it, j) => ({ notas: [nota(ctx, mano, it, { rot: String(j + 1), exacta: true })] })) };
  }).filter(Boolean);
}

const diaDe = (d) => (d.getFullYear() * 12 + d.getMonth()) * 31 + d.getDate();   // el día de la persona, como número: la semilla de las melodías

// ─── El catálogo ───
// opc: {mano:"L"|"R", dir:"sube"|"baja"|"ida"}. armar(ctx, opc) devuelve los ejercicios de la serie, sin los que esa mano no puede tocar.
export function catalogo(seriesProfesor = []) {
  const S = [];
  const def = (id, grupo, titulo, desc, armar) => S.push({ id, grupo, titulo, desc, armar: (ctx, opc) => armar(ctx, opc).filter(Boolean) });
  const grupoDe = (tipo) => (soloEscala(tipo) ? "penta" : "escalas");   // las pentatónicas, en su propio grupo (Mauro, 25-dic-2026: «separá las pentatónicas de las escalas en el estudio diario»)
  const roots = (tipo) => (tipo === "mayor" || tipo === "crom" || tipo === "pentaM" ? RAICES_MAYOR : RAICES_MENOR);
  [["mayor", "Escalas mayores"], ["menor", "Escalas menores naturales"], ["menorA", "Escalas menores armónicas"], ["menorM", "Escalas menores melódicas"], ["pentaM", "Pentatónicas mayores"], ["pentam", "Pentatónicas menores"], ["crom", "Escala cromática"]].forEach(([tipo, titulo]) =>
    def("esc-" + tipo, grupoDe(tipo), titulo, "Una octava, en todas las tonalidades que la mano alcanza.", (ctx, o) => roots(tipo).map((root) => ejercicioEscala(ctx, { tipo, root, mano: o.mano, dir: o.dir }))));
  [["mayor", "Escalas mayores en dos octavas"], ["menor", "Escalas menores en dos octavas"], ["pentaM", "Pentatónicas mayores en dos octavas"], ["pentam", "Pentatónicas menores en dos octavas"]].forEach(([tipo, titulo]) =>
    def("dos-" + tipo, grupoDe(tipo), titulo, "Dos octavas seguidas (el «camino» del Entrenador).", (ctx, o) => roots(tipo).map((root) => dosOctavas(ctx, { tipo, root, mano: o.mano }))));
  [["pentaM", "Pentatónicas mayores en todo el teclado"], ["pentam", "Pentatónicas menores en todo el teclado"]].forEach(([tipo, titulo]) =>
    def("todo-" + tipo, "penta", titulo, "Todas las octavas, de la nota más grave a la más aguda.", (ctx, o) => roots(tipo).map((root) => ejercicioTodo(ctx, { tipo, root, mano: o.mano, dir: o.dir }))));
  PATRONES.forEach((p) => def("gra-" + p.id, "grados", p.nombre, "Los grados de la escala en otro orden: primero las mayores y después las menores.", (ctx, o) =>
    [...RAICES_MAYOR.map((root) => ejercicioGrados(ctx, { tipo: "mayor", root, mano: o.mano, patron: p.id })), ...RAICES_MENOR.map((root) => ejercicioGrados(ctx, { tipo: "menor", root, mano: o.mano, patron: p.id }))]));
  [["M", "none", "mayores", "Acordes mayores"], ["m", "none", "menores", "Acordes menores"], ["M", "b7", "de séptima dominante", "Acordes de séptima dominante"], ["m", "b7", "menores con séptima", "Acordes menores con séptima"], ["M", "M7", "con séptima mayor", "Acordes con séptima mayor"]].forEach(([base, sept, nombre]) =>
    def(`arp-${base}-${sept}`, "arpegios", `Arpegios ${nombre}`, "Las notas del acorde de a una, subiendo una octava.", (ctx, o) => RAICES_MAYOR.map((root) => arpegio(ctx, { root, base, sept, mano: o.mano, nombre }))));
  def("acor-M", "acordes", "I – IV – V7 – I en mayor", "Acordes con las dos manos, todas las tonalidades.", (ctx) => RAICES_MAYOR.map((root) => progresion(ctx, { root, modo: "M" })));
  def("acor-m", "acordes", "i – iv – V7 – i en menor", "Acordes con las dos manos, todas las tonalidades.", (ctx) => RAICES_MENOR.map((root) => progresion(ctx, { root, modo: "m" })));
  def("quin-m", "acordes", "Círculo de quintas en menor", "Los siete acordes de séptima de cada tonalidad menor y el que lleva a la siguiente, con una mano.", (ctx, o) => RAICES_QUINTAS.map((root) => quintas(ctx, { root, mano: o.mano })));
  // estudio-1 (Mariano): la escala con la mano elegida y sus acordes con la otra. Es un estudio avanzado: a un alumno sólo se le ofrece si se lo habilitan (niveles.js, OPTATIVOS)
  [["mayor", "Escalas mayores"], ["menor", "Escalas menores naturales"], ["menorA", "Escalas menores armónicas"], ["menorM", "Escalas menores melódicas"]].forEach(([tipo, titulo]) => [false, true].forEach((sept) =>
    def(`est-${tipo}-${sept ? 7 : 3}`, "estudio", sept ? `${titulo} con acordes de séptima` : `${titulo} con tríadas`, "La escala con la mano elegida y, en cada nota, su acorde con la otra. Con «Mano que practica» se cambian.", (ctx, o) => raicesDe(tipo).map((root) => ejercicioEstudio(ctx, { tipo, root, mano: o.mano, dir: o.dir, sept })))));
  // niveles-6: las melodías del «Estudio diario», acá sin apuro (espera cada toque). Cambian todos los días. Optativas: se las tilda el profesor o el administrador
  [["mayor", "Melodías en mayor"], ["menor", "Melodías en menor"], ["pentaM", "Melodías pentatónicas mayores"], ["pentam", "Melodías pentatónicas menores"], ["mayor", "Melodías en mayor con notas de paso", true], ["menor", "Melodías en menor con notas de paso", true]].forEach(([tipo, titulo, paso]) =>
    def(`mel-${tipo}${paso ? "-paso" : ""}`, "melodias", titulo, paso ? "Con algunas notas de afuera de la escala, que la adornan. Cambian cada día." : "Una melodía distinta en cada tonalidad. Cambian cada día.", (ctx, o) => roots(tipo).map((root) => ejercicioMelodia(ctx, { tipo, root, mano: o.mano, paso, semilla: o.dia ?? diaDe(new Date()) }))));
  LIN_TIPOS.forEach(([tipo, titulo]) => def("lin-" + tipo, "lineas", titulo, "Ubicar los botones recorriendo el teclado línea por línea.", (ctx, o) => lineas(ctx, { tipo, mano: o.mano })));
  return [...S, ...seriesProfesor];
}

// ─── Las tareas del profesor (clases/{id} de la base) ───
function ejercicioDeTarea(ctx0, e, id) {
  const mano = e.mano === "izq" ? "L" : "R", ctx = contexto(ctx0.btns.L, ctx0.btns.R, e.fuelle === "cierra" ? "cierra" : "abre");
  if (e.tipo === "acorde") {
    const p = e.ac && pasoAcorde(ctx, e.ac);
    return p && { id, titulo: p.titulo, detalle: "Tocá juntos los botones iluminados", mano: "LR", fuelle: ctx.fuelle, pasos: [p] };
  }
  if (e.tipo !== "escala") return null;
  const dedos = Array.isArray(e.dedos) ? e.dedos : [];
  let ej = null;
  if (Array.isArray(e.ruta) && e.ruta.length) {   // el camino exacto que dejó el profesor, con su digitación
    const pasos = e.ruta.map((r) => { const it = itemDe(ctx, mano, r.b); return it && { notas: [nota(ctx, mano, it, { rot: String(r.g ?? ""), sub: r.n || nombreOct(it), ...(r.d ? { dedo: r.d } : {}) })] }; });
    if (!pasos.some((p) => !p)) ej = { pasos, titulo: `Escala ${escDef(e.escala).nombre.toLowerCase()} de ${nombreLat(e.root)}` };
  }
  if (!ej) {
    ej = ejercicioEscala(ctx, { tipo: e.escala, root: e.root, mano, dir: e.dir === "baja" ? "baja" : "sube" });
    if (!ej) return null;
    ej.pasos.forEach((p, i) => { if (dedos[i]) p.notas[0].dedo = dedos[i]; });
  }
  return { id, titulo: ej.titulo, detalle: `Mano ${nombreMano[mano]}${e.texto ? ". " + e.texto : ""}`, mano, fuelle: ctx.fuelle, pasos: ej.pasos };
}

// Una serie por cada clase. `clases` ya viene con las que esta persona puede ver (shared/tareas/useClases.js).
export function seriesDeTareas(clases) {
  if (!Array.isArray(clases)) return [];
  return clases.map((c) => ({ id: "tarea-" + c.id, grupo: "profesor", titulo: c.nombre, desc: "Los ejercicios de la clase, con el camino y los dedos que dejó el profesor.",
    armar: (ctx) => (c.ejercicios || []).map((e, k) => ejercicioDeTarea(ctx, e, `tarea-${c.id}-${k}`)).filter(Boolean) }));
}
