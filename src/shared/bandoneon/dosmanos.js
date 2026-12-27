// dosmanos-1 (27-dic-2026, Mariano: «practicar a una mano… que vaya corriendo la mano izquierda y nosotros tocamos la melodía en mano derecha… y lo mismo de la otra forma… primero una mano,
// después la otra y después recién se juntan»): una canción A DOS MANOS. Lógica pura (sin pantalla); la prueba es pruebas/dosmanos.mjs.
//
// La canción es la de siempre (cancion.js) con una lista más: `izq`, lo que toca la mano izquierda ({t, d, midi, …}). En una canción a dos manos cada mano puede llevar acordes y notas que se
// superponen (un bajo tenido y otra voz arriba). `notas` es la derecha.
// El fuelle es UNO para las dos manos: en cada momento se elige una dirección en la que estén TODAS las notas que arrancan juntas, con los mismos criterios de cancion.js (no más de FUELLE_MAXIMO
// seguidos, cambiar en una pausa o en el primer tiempo) y uno más: no cambiar mientras otra nota sigue sonando.
import { contexto, nota, nombreOct } from "./guiada.js";
import { BTN_SIZE } from "./layouts.js";
import { ajustarContexto } from "./afinacion.js";
import { FUELLES, corridaMaxima, costoCambio, penaCorrida } from "./cancion.js";

export const PRACTICAS = ["R", "L", "dos"];
export const esDeDos = (c) => !!c && Array.isArray(c.izq) && c.izq.length > 0;
const TENIDA = 14;   // cuánto cuesta cambiar el fuelle con una nota sonando (más que a contratiempo: la corta)

/** Las notas de las dos manos agrupadas por el momento en que arrancan: [{t, d (hasta el próximo arranque o el final), notas:[{n, mano, k}]}]. */
export function eventosDe(c) {
  const todas = [...c.notas.map((n, k) => ({ n, mano: "R", k })), ...(c.izq || []).map((n, k) => ({ n, mano: "L", k }))].sort((a, b) => a.n.t - b.n.t || (a.mano === b.mano ? a.k - b.k : a.mano === "L" ? -1 : 1));
  const out = [];
  for (const x of todas) { const u = out[out.length - 1]; if (u && Math.abs(u.t - x.n.t) < 1e-6) u.notas.push(x); else out.push({ t: x.n.t, notas: [x] }); }
  let fin = 0;
  out.forEach((e, i) => { fin = Math.max(fin, ...e.notas.map((x) => x.n.t + x.n.d)); e.d = Math.max(0.01, (i + 1 < out.length ? Math.min(fin, out[i + 1].t) : fin) - e.t); });
  return out;
}

/** Elige el fuelle de cada momento y el botón de cada nota. `opciones`: soloFuelle, afinacion (como en `preparar`), `fijos` = {índice del momento: "abre"|"cierra"} y `practica`: "R", "L" o "dos".
 *  Devuelve {prep} con `notas` = lo que se practica, `otras` = la otra mano (la que puede sonar sola) y `eventos` = el fuelle en el tiempo; o {falta:[índices de los momentos que no se pueden tocar]}. */
export function prepararDos(c, leftBtns, rightBtns, opciones = {}) {
  const practica = PRACTICAS.includes(opciones.practica) ? opciones.practica : "R", fijos = opciones.fijos || {};
  const ctxs = Object.fromEntries(FUELLES.map((f) => [f, ajustarContexto(contexto(leftBtns, rightBtns, f), opciones.afinacion)]));
  const fuelles = FUELLES.includes(opciones.soloFuelle) ? [opciones.soloFuelle] : FUELLES;
  const evs = eventosDe(c);
  const candidatos = (x, f) => ctxs[f].items[x.mano].filter((it) => it.midi === x.n.midi && (!x.n.boton || it.b.id === x.n.boton));
  const cand = evs.map((e, i) => fuelles.filter((f) => (!FUELLES.includes(fijos[i]) || fijos[i] === f) && e.notas.every((x) => (!x.n.fuelle || x.n.fuelle === f) && candidatos(x, f).length)));
  const falta = cand.map((x, i) => (x.length ? -1 : i)).filter((i) => i >= 0);
  if (falta.length) return { falta };

  // Dónde está cada mano en cada momento (el centro de lo que toca), para que la mano se mueva poco
  const centro = evs.map((e) => Object.fromEntries(FUELLES.map((f) => [f, Object.fromEntries(["L", "R"].map((m) => {
    const bs = e.notas.filter((x) => x.mano === m).map((x) => candidatos(x, f)[0]).filter(Boolean);
    return [m, bs.length ? { x: bs.reduce((s, i) => s + i.b.x, 0) / bs.length, y: bs.reduce((s, i) => s + i.b.y, 0) / bs.length } : null];
  }))])));
  const previoDe = (i, m) => { for (let j = i - 1; j >= 0 && j > i - 6; j--) if (centro[j].abre[m] || centro[j].cierra[m]) return j; return -1; };
  const mover = (i, fa, f) => ["L", "R"].reduce((s, m) => {
    const a = centro[i][f][m], j = a ? previoDe(i, m) : -1, b = j >= 0 ? centro[j][fa][m] : null;
    return s + (a && b ? Math.hypot(a.x - b.x, a.y - b.y) / BTN_SIZE : 0);
  }, 0);
  const porTiempo = 60 / c.tempo, porCompas = Array.isArray(c.compas) && c.compas[0] > 0 && c.compas[1] > 0 ? (c.compas[0] * 4) / c.compas[1] : 0;
  const fuerte = (t) => porCompas > 0 && Math.abs(t / porCompas - Math.round(t / porCompas)) * porCompas < 1e-6;
  const tenidas = evs.map((e, i) => evs.slice(Math.max(0, i - 40), i).reduce((s, a) => s + a.notas.filter((x) => x.n.t + x.n.d > e.t + 1e-6).length, 0));
  const TOPE = 160;   // cuartos de tiempo
  let capa = new Map(cand[0].map((f) => [f + "|" + Math.min(TOPE, Math.round(evs[0].d * 4)), { costo: 0, ant: null }]));
  const capas = [capa];
  for (let i = 1; i < evs.length; i++) {
    const nueva = new Map(), paso = evs[i].t - evs[i - 1].t, gap = paso - evs[i - 1].d;
    for (const f of cand[i]) for (const [clave, est] of capa) {
      const [fa, rr] = clave.split("|"), r = Number(rr); let costo = est.costo + mover(i, fa, f), run;
      if (fa !== f) { costo += costoCambio(gap, fuerte(evs[i].t)) + TENIDA * tenidas[i]; run = Math.round(evs[i].d * 4); }
      else { run = r + Math.round((paso + evs[i].d - evs[i - 1].d) * 4); costo += penaCorrida((run / 4) * porTiempo) - penaCorrida((r / 4) * porTiempo); }
      const nk = f + "|" + Math.min(TOPE, run), viejo = nueva.get(nk);
      if (!viejo || costo < viejo.costo) nueva.set(nk, { costo, ant: clave });
    }
    capa = nueva; capas.push(capa);
  }
  let clave = null, mejor = Infinity;
  for (const [k, e] of capa) if (e.costo < mejor) { mejor = e.costo; clave = k; }
  const dir = new Array(evs.length);
  for (let i = evs.length - 1; i >= 0; i--) { dir[i] = clave.split("|")[0]; clave = capas[i].get(clave).ant; }

  // El botón: si la misma nota está en dos lugares, el más cercano al último de esa mano (y nunca dos veces el mismo en un acorde)
  const ult = { L: null, R: null }, hechas = { L: [], R: [] };
  evs.forEach((e, i) => {
    const f = dir[i], usados = new Set();
    for (const x of e.notas) {
      const cs = candidatos(x, f), libres = cs.filter((it) => !usados.has(it.b.id)), u = ult[x.mano];
      const it = (libres.length ? libres : cs).reduce((a, b) => (u && Math.hypot(b.b.x - u.x, b.b.y - u.y) < Math.hypot(a.b.x - u.x, a.b.y - u.y) ? b : a));
      usados.add(it.b.id); ult[x.mano] = it.b;
      hechas[x.mano].push({ ...nota(ctxs[f], x.mano, it, {}), t: x.n.t, d: x.n.d, fuelle: f, lat: f === "abre" ? it.b.abre : it.b.cierra, sub: x.n.nom ? x.n.nom + it.oct : nombreOct(it), ...(x.n.dedo ? { dedo: x.n.dedo } : {}) });
    }
  });
  const eventos = evs.map((e, i) => {   // `sub`: cómo se nombra ese momento en el editor del fuelle (su nota más aguda, y cuántas más)
    const n = e.notas.reduce((a, b) => (b.n.midi > a.n.midi ? b : a)), it = candidatos(n, dir[i])[0];
    return { t: e.t, d: e.d, fuelle: dir[i], sub: (n.n.nom ? n.n.nom + it.oct : nombreOct(it)) + (e.notas.length > 1 ? ` +${e.notas.length - 1}` : "") };
  });
  const notas = practica === "dos" ? [...hechas.L, ...hechas.R].sort((a, b) => a.t - b.t) : hechas[practica];
  const { izq, ...resto } = c;
  return { prep: { ...resto, mano: practica === "L" ? "L" : "R", practica, notas, otras: practica === "dos" ? [] : hechas[practica === "R" ? "L" : "R"], eventos,
    fin: Math.max(...evs.map((e) => e.t + e.d)), cambios: eventos.filter((e, i) => i && e.fuelle !== eventos[i - 1].fuelle).length, corridaMax: corridaMaxima(eventos, c.tempo) } };
}

/** Dar vuelta el fuelle a mano (el toque en el cartel): qué momentos cambian. `lista` = los momentos (o las notas, en una canción de una mano) y `bt` = por dónde va.
 *  Cambia desde lo que suena, o lo que viene, hasta el próximo cambio que ya tenía la canción. Si una nota no está en esa dirección, se cambia hasta la anterior.
 *  `probar(fijos)` → {prep} | {falta}. Devuelve {fijos, a, desde, hasta} o {no: índice} si ni la primera se puede. */
export function voltearFuelle(lista, bt, probar) {
  let i = lista.findIndex((x) => x.t + x.d > bt + 1e-9); if (i < 0) i = lista.length - 1;
  const f = lista[i].fuelle, a = f === "abre" ? "cierra" : "abre", base = lista.map((x) => x.fuelle);
  let j = i; while (j + 1 < lista.length && lista[j + 1].fuelle === f) j++;
  while (j >= i) {
    const fijos = Object.fromEntries(base.map((x, k) => [k, k >= i && k <= j ? a : x])), r = probar(fijos);
    if (r.prep) return { fijos, a, desde: i, hasta: j };
    const malas = (r.falta || []).filter((k) => k >= i && k <= j);
    j = (malas.length ? Math.min(...malas) : i) - 1;
  }
  return { no: i, a };
}

/** Los golpes del metrónomo entre `desde` y `hasta` (en tiempos de la canción): [{t, fuerte}]. El pulso es la figura del compás (en 6/8, la corchea). `corrida` = dónde empieza la parte que se practica. */
export function golpes(compas, desde, hasta, corrida = 0) {
  const [n, den] = Array.isArray(compas) && compas[0] > 0 && compas[1] > 0 ? compas : [4, 4], u = 4 / den, out = [];
  for (let k = Math.ceil((desde + corrida) / u - 1e-6); k * u - corrida < hasta - 1e-9; k++) out.push({ t: k * u - corrida + 0, fuerte: ((k % n) + n) % n === 0 });
  return out;
}
