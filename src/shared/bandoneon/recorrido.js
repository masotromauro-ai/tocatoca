// Por dónde va la escala en el «Estudio diario» (estudio-4, 25-dic-2026, pedido de Mariano: «recorrer todo el teclado, ida y vuelta… completo abriendo y completo cerrando…
// cada 4 notas abra, cada 4 notas cierra… un estudio aleatorio, que te haga ir de una nota a otra»). Lógica pura, sin pantalla. Banco: pruebas/estudio.mjs.
// Una nota del recorrido: {m: altura, deg: grado, tipo: de qué escala es (la melódica baja como la natural)}. Un paso: {esc: nota de guiada.js, fue: "abre"|"cierra", tipo}.

import { CHROMATIC, buildScale, nombreLat, noteIdx } from "../teoria/notas.js";
import { GRADO_LABEL } from "../teoria/etiquetas.js";
import { ESC_ENT } from "./camino.js";
import { contexto, ejercicioEscala, nombreMano, nota } from "./guiada.js";
import { conPaso, melodia } from "./melodia.js";

export const LARGO_SALTOS = 32;   // notas de una melodía a saltos: ocho compases de cuatro
/** Las dos que son una melodía con ritmo, compases y acordes. */
export const esMelodia = (orden) => orden === "melodia" || orden === "paso";
export const CADA = 4;            // «cambia cada 4 notas»
const escDef = (id) => ESC_ENT.find((e) => e.id === id) || ESC_ENT[0];
const comoBaja = (tipo) => (tipo === "menorM" ? "menor" : tipo);
/** El mismo teclado con el otro fuelle (o con el que se pida). */
export const conFuelle = (ctx, f) => (ctx.fuelle === f ? ctx : contexto(ctx.btns.L, ctx.btns.R, f));

/** Las notas de la escala que esa mano tiene en TODOS esos fuelles, seguidas y sin huecos, de grave a aguda: el tramo más largo (al teclado le faltan notas sólo cerca de las puntas). */
export function tramoDe(ctxs, mano, tipo, root) {
  const ivs = escDef(tipo).ivs, pc = noteIdx(root), hay = ctxs.map((c) => new Set(c.items[mano].map((i) => i.midi))), todas = [...hay[0]], tramos = [[]];
  for (let m = Math.min(...todas); m <= Math.max(...todas); m++) {
    const deg = ivs.indexOf((m - pc + 120) % 12);
    if (deg < 0) continue;
    if (hay.every((h) => h.has(m))) tramos[tramos.length - 1].push({ m, deg, tipo }); else tramos.push([]);
  }
  return tramos.reduce((a, b) => (b.length > a.length ? b : a));
}

// Una octava, de tónica a tónica, dentro de los tramos: la más cercana a la que usa la escala de siempre
function octavaDe(ctxs, mano, tipo, root, sube, baja) {
  const e = ejercicioEscala(ctxs[0], { tipo, root, mano, dir: "sube" }), cerca = e ? e.pasos[0].notas[0].midi : sube[0].m, entra = (t, m) => t.some((x) => x.m === m) && t.some((x) => x.m === m + 12);
  const ini = sube.filter((x) => x.deg === 0 && entra(sube, x.m) && entra(baja, x.m)).map((x) => x.m).sort((a, b) => Math.abs(a - cerca) - Math.abs(b - cerca))[0];
  return ini === undefined ? null : (t) => t.filter((x) => x.m >= ini && x.m <= ini + 12);
}

/** El orden de las notas subiendo, bajando o de ida y vuelta. La ida y vuelta arranca en la tónica más grave, llega arriba de todo, baja hasta el fondo y termina en la tónica: pasa por todo el teclado. */
export function ordenar(sube, baja, dir) {
  if (dir === "sube") return sube;
  if (dir === "baja") return [...baja].reverse();
  const k = sube.findIndex((x) => x.deg === 0), t = sube[k], arriba = sube[sube.length - 1].m, vuelta = baja.filter((x) => x.m < arriba).reverse(), fondo = vuelta[vuelta.length - 1].m;
  return [...sube.slice(k), ...vuelta, ...(fondo > t.m ? [t] : sube.filter((x) => x.m > fondo && x.m <= t.m))];
}

/** Por terceras (d = 2) o por cuartas (d = 3): Do Mi, Re Fa, Mi Sol… subiendo, y al revés bajando (melodia-1, Mariano: «por segunda es la normal, por tercera, por cuartas»). Termina en la última nota de la escala. */
export function saltear(l, d) { const r = []; for (let i = 0; i + d < l.length; i++) r.push(l[i], l[i + d]); return r; }
function porIntervalos(sube, baja, dir, d) {
  const bajando = (l) => saltear([...l].reverse(), d);
  if (dir === "sube") return saltear(sube, d);
  if (dir === "baja") return bajando(baja);
  const k = sube.findIndex((x) => x.deg === 0), t = sube[k], ida = saltear(sube.slice(k), d), vuelta = bajando(baja), fondo = vuelta[vuelta.length - 1].m;
  return [...ida, ...vuelta, ...(fondo > t.m ? [t] : sube.filter((x) => x.m > fondo && x.m <= t.m))].filter((x, i, l) => !i || x.m !== l[i - 1].m);   // arriba de todo la nota no se repite
}

// Un azar que se puede repetir: con la misma semilla sale la misma melodía
const azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Una melodía dentro de esas notas que NO es la escala: saltos de hasta una octava, nunca la misma nota dos veces seguidas ni más de dos pasos hacia el mismo lado. Empieza y termina en la tónica.
 *  De unos pocos intentos queda el que pasa por más notas: si no, a veces se quedaba en una sola zona del teclado. */
export function saltar(notas, semilla = 1, largo = LARGO_SALTOS) {
  let mejor = null;
  for (let k = 0; k < 8 && !(mejor && mejor.n >= notas.length * 0.9); k++) { const l = intento(notas, semilla * 7919 + k * 104729 + 13, largo), n = new Set(l).size; if (!mejor || n > mejor.n) mejor = { l, n }; }
  return mejor.l;
}
function intento(notas, semilla, largo) {
  const r = azar(semilla), tonicas = notas.map((x, i) => (x.deg === 0 ? i : -1)).filter((i) => i >= 0), tope = new Set(notas.map((x) => x.deg)).size;
  const veces = notas.map(() => 0), l = [tonicas[Math.floor(r() * tonicas.length)]]; veces[l[0]]++;
  while (l.length < largo - 1) {
    const i = l[l.length - 1], a = l[l.length - 2], b = l[l.length - 3], s = a === undefined ? 0 : Math.sign(i - a), seguidas = b !== undefined && Math.sign(a - b) === s;
    const van = notas.map((_, j) => j).filter((j) => j !== i && Math.abs(j - i) <= tope), bien = van.filter((j) => j !== a && !(seguidas && Math.sign(j - i) === s)), l2 = bien.length ? bien : van;
    // pesan más las zonas que todavía no se tocaron (así aparece todo el teclado) y los saltos medianos, que son los que se cantan
    const nuevas = (j) => veces.slice(Math.max(0, j - 3), j + 4).filter((v) => !v).length;
    const peso = l2.map((j) => { const d = Math.abs(j - i); return (d === 1 ? 1 : d <= 4 ? 2 : 0.8) * (1 + nuevas(j)) / (1 + 3 * veces[j]); });
    let x = r() * peso.reduce((p, q) => p + q, 0), k = 0; while (k < l2.length - 1 && (x -= peso[k]) > 0) k++;
    l.push(l2[k]); veces[l2[k]]++;
  }
  const u = l[l.length - 1]; l.push(tonicas.filter((i) => i !== u).sort((p, q) => Math.abs(p - u) - Math.abs(q - u))[0]);
  return l.map((i) => notas[i]);
}

// Qué botón es cada nota con un fuelle: si está en dos, el más cercano al de la nota anterior. Siempre el mismo, a la ida y a la vuelta.
function botones(ctx, mano, notas, root) {
  const lejos = (a, b) => Math.hypot(a.b.x - b.b.x, a.b.y - b.b.y), por = new Map(); let antes = null;
  for (const { m, deg, tipo } of notas) {
    const ivs = escDef(tipo).ivs, it = ctx.items[mano].filter((i) => i.midi === m).reduce((a, b) => (antes && lejos(antes, b) < lejos(antes, a) ? b : a)); antes = it;
    por.set(m, nota(ctx, mano, it, { rot: GRADO_LABEL[ivs[deg]], sub: nombreLat(buildScale(root, ivs)[deg]) + it.oct }));
  }
  return por;
}

// Una nota de fuera de la escala: con sostenido si sube a la que sigue y con bemol si baja
function deAfuera(ctx, mano, m, sigue, root) {
  const it = ctx.items[mano].find((i) => i.midi === m), s = CHROMATIC[m % 12], b = { "C#": "Db", "D#": "Eb", "F#": "Gb", "G#": "Ab", "A#": "Bb" }[s];
  return nota(ctx, mano, it, { rot: GRADO_LABEL[(m - noteIdx(root) + 120) % 12], sub: nombreLat(sigue < m && b ? b : s) + it.oct });
}

/** El recorrido entero. `todo`: todo el teclado (si no, una octava). `orden`: "escala", "tercera", "cuarta", "melodia", "paso" (la melodía con notas de paso) o "saltos". En una melodía los dos fuelles tocan la misma y «cuatro» cambia en cada compás. `fue`: "uno" (el fuelle de ctx), "dos" (completo abriendo y después completo cerrando)
 *  o "cuatro" (cambia cada cuatro notas: usa sólo las que están en los dos fuelles). Devuelve {pasos, mapas}; mapas["abre|mayor"] = {botón: grado}, todas las notas que se pueden usar. null si no se puede. */
export function recorrido(ctx, { tipo, root, mano, dir = "sube", todo = false, orden = "escala", fue = "uno", semilla = 1 }) {
  const saltos = orden === "saltos", mel = esMelodia(orden), mapas = {}, tb = mel ? tipo : comoBaja(tipo);   // una melodía en menor melódica no es una escala que baja: usa una sola
  const una = (ctxs, k) => {   // el mismo camino, con el botón de cada fuelle
    let sube = tramoDe(ctxs, mano, tipo, root), baja = tb === tipo ? sube : tramoDe(ctxs, mano, tb, root);
    if (sube.length <= escDef(tipo).ivs.length || baja.length <= escDef(tb).ivs.length) return null;
    if (!todo) { const corta = octavaDe(ctxs, mano, tipo, root, sube, baja); if (!corta) return null; sube = corta(sube); baja = corta(baja); }
    const de = {}; for (const c of ctxs) for (const l of tb === tipo ? [sube] : [sube, baja]) { const k2 = c.fuelle + "|" + l[0].tipo; de[k2] = botones(c, mano, l, root); mapas[k2] = Object.fromEntries([...de[k2].values()].map((n) => [n.id, n.rot])); }
    if (mel) {
      const r = azar(semilla * 7919 + 13), base = melodia(sube, r, { tipo, ancho: todo }), hay = (m) => ctxs.every((c) => c.items[mano].some((i) => i.midi === m));
      const l = orden === "paso" ? conPaso(base, r, hay, escDef(tipo).ivs.map((i) => (i + noteIdx(root)) % 12)) : base;
      return (fue === "dos" ? ctxs : [null]).flatMap((c0) => l.map((x, i) => { const c = c0 || ctxs[x.c % ctxs.length];
        return { esc: x.fuera ? deAfuera(c, mano, x.m, l[i + 1].m, root) : de[c.fuelle + "|" + tipo].get(x.m), fue: c.fuelle, tipo, d: x.d, c: x.c, g: x.g, inicio: x.t === 0, fuera: x.fuera }; }));
    }
    const d = { tercera: 2, cuarta: 3 }[orden];
    return (saltos ? saltar(sube, semilla + k) : d ? porIntervalos(sube, baja, dir, d) : ordenar(sube, baja, dir)).map((x, i) => { const f = ctxs[Math.floor(i / CADA) % ctxs.length].fuelle; return { esc: de[f + "|" + x.tipo].get(x.m), fue: f, tipo: x.tipo }; });
  };
  const dos = ["abre", "cierra"].map((f) => conFuelle(ctx, f)), partes = fue === "uno" ? [una([ctx], 0)] : fue === "dos" && !mel ? dos.map((c, k) => una([c], k)) : [una(dos, 0)];
  return partes.some((p) => !p) ? null : { pasos: partes.flat(), mapas };
}

/** Una escala en todo el teclado como ejercicio de la Práctica guiada, con el fuelle de ctx. */
export function ejercicioTodo(ctx, { tipo, root, mano, dir }) {
  const r = recorrido(ctx, { tipo, root, mano, dir, todo: true });
  return r && { id: ["todo", tipo, root, mano, dir].join("-"), titulo: `Escala ${escDef(tipo).nombre.toLowerCase()} de ${nombreLat(root)}, todo el teclado`, detalle: `Mano ${nombreMano[mano]}, ${dir === "baja" ? "baja" : dir === "ida" ? "sube y baja" : "sube"}`, mano, fuelle: ctx.fuelle,
    pasos: r.pasos.map((p) => ({ notas: [p.esc] })) };
}

/** Una melodía como ejercicio de la Práctica guiada (espera cada toque, así que no lleva el ritmo). La misma semilla da siempre la misma; va en el id, para que los dedos anotados no pasen a otra. */
export function ejercicioMelodia(ctx, { tipo, root, mano, paso = false, semilla = 1 }) {
  const r = recorrido(ctx, { tipo, root, mano, orden: paso ? "paso" : "melodia", semilla: semilla * 12 + noteIdx(root) });
  return r && { id: ["mel", tipo + (paso ? "P" : ""), root, mano, semilla].join("-"), titulo: `Melodía en ${nombreLat(root)}, ${escDef(tipo).nombre.toLowerCase()}`, detalle: `Mano ${nombreMano[mano]}`, mano, fuelle: ctx.fuelle, pasos: r.pasos.map((p) => ({ notas: [p.esc] })) };
}
