// partitura-1 (28-dic-2026, Mauro: «empezá con abrir una partitura»; Mariano votó que sí) — una partitura MusicXML → los campos del editor de canciones.
// Lógica pura, sin pantalla ni DOM (la prueba es pruebas/partitura.mjs). El archivo lo abre archivoPartitura.js; acá se lee la música:
//   leerPartitura(xml)                 → lo escrito: instrumentos, compases, título, tempo…
//   formularioDePartitura(p, opciones) → { f (los campos del editor), avisos, ordenes }
// Lo que no se puede llevar tal cual (cambios de compás o de tempo, adornos) se AVISA: no se inventa ni se calla.
import { notasATexto } from "./texto.js";
import { NoSeAbre } from "./archivoPartitura.js";

// ─── Un lector de XML mínimo: {n: nombre, a: atributos, h: hijos, t: texto} ───
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const ent = (s) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (x, e) => { if (e[0] !== "#") return ENT[e] ?? x; const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : ""; });
export function xml(s) {
  const raiz = { n: "", a: {}, h: [], t: "" }, pila = [raiz], re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<!DOCTYPE(?:[^[>]|\[[\s\S]*?\])*>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:"[^"]*"|'[^']*'|[^"'>])*?)(\/?)>|([^<]+)/g;
  for (let m; (m = re.exec(s));) {
    const u = pila[pila.length - 1];
    if (m[1] !== undefined) u.t += m[1]; else if (m[6] !== undefined) u.t += ent(m[6]);
    else if (m[2]) { if (pila.length < 2 || u.n !== m[2]) throw new NoSeAbre("La partitura está dañada o llegó incompleta. Probá exportarla de nuevo."); pila.pop(); }
    else if (m[3]) { const a = {}; for (const x of m[4].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) a[x[1]] = ent(x[2] ?? x[3]); const e = { n: m[3], a, h: [], t: "" }; u.h.push(e); if (!m[5]) pila.push(e); }
  }
  if (pila.length !== 1) throw new NoSeAbre("La partitura está dañada o llegó incompleta. Probá exportarla de nuevo.");
  return raiz;
}
const hijo = (e, ...ruta) => ruta.reduce((x, n) => x && x.h.find((y) => y.n === n), e);
const todos = (e, n) => (e ? e.h.filter((x) => x.n === n) : []);
const dentro = (e, n) => (e ? e.h.flatMap((x) => (x.n === n ? [x] : dentro(x, n))) : []);
const txt = (e) => (e ? e.t.replace(/\s+/g, " ").trim() : "");
const num = (e, si = 0) => { const x = Number(txt(e)); return e && txt(e) && Number.isFinite(x) ? x : si; };
const r4 = (x) => Math.round(x * 10000) / 10000;

const PASO = { C: ["Do", 0], D: ["Re", 2], E: ["Mi", 4], F: ["Fa", 5], G: ["Sol", 7], A: ["La", 9], B: ["Si", 11] };
const MAYOR = ["Dob", "Solb", "Reb", "Lab", "Mib", "Sib", "Fa", "Do", "Sol", "Re", "La", "Mi", "Si", "Fa#", "Do#"], MENOR = ["Lab", "Mib", "Sib", "Fa", "Do", "Sol", "Re", "La", "Mi", "Si", "Fa#", "Do#", "Sol#", "Re#", "La#"];
const FIGURA = { whole: 4, half: 2, quarter: 1, eighth: 0.5, "16th": 0.25 };

/** El texto MusicXML → { titulo, autor, compas, tempo, tonalidad, instrumentos: [{nombre, pentagramas, claves}], compases, dice: {…} }.
 *  Cada compás: { num, largo, corto, notas: [{i (instrumento), p (pentagrama), t, d, midi, nom, dedo, sigue, viene}], marca, desde (‖:), hasta (:‖ veces), casilla: [1,2…], salto… } */
export function leerPartitura(texto) {
  const s = hijo(xml(texto), "score-partwise"); if (!s) throw new NoSeAbre("No es una partitura que se pueda abrir.");
  const creditos = todos(s, "credit").filter((c) => txt(hijo(c, "credit-type")) === "title").map((c) => txt(hijo(c, "credit-words")));
  const p = { titulo: txt(hijo(s, "work", "work-title")) || txt(hijo(s, "movement-title")) || creditos[0] || "", autor: [...new Set(todos(hijo(s, "identification"), "creator").map(txt).filter(Boolean))].join(", "),
    compas: null, tempo: 0, tonalidad: "", instrumentos: [], compases: [], dice: { compas: false, tempo: false, adornos: 0, tono: false } };
  const lista = todos(hijo(s, "part-list"), "score-part");
  todos(s, "part").forEach((parte, i) => {
    const ficha = lista.find((x) => x.a.id === parte.a.id), ins = { nombre: txt(hijo(ficha, "part-name")) || `Instrumento ${i + 1}`, pentagramas: 1, claves: {} };
    p.instrumentos.push(ins);
    let div = 1, trans = 0, nominal = 4, casilla = null, tonoDe = null;
    todos(parte, "measure").forEach((me, k) => {
      const c = p.compases[k] || (p.compases[k] = { num: me.a.number || String(k + 1), largo: 0, notas: [], corto: false });
      let t = 0, onset = 0, max = 0, suena = 0;
      for (const e of me.h) {
        if (e.n === "attributes") {
          if (hijo(e, "divisions")) div = num(hijo(e, "divisions"), 1) || 1;
          if (hijo(e, "staves")) ins.pentagramas = Math.max(1, num(hijo(e, "staves"), 1));
          for (const cl of todos(e, "clef")) ins.claves[cl.a.number || 1] ??= txt(hijo(cl, "sign"));
          const tr = hijo(e, "transpose"); if (tr) trans = Math.round(num(hijo(tr, "chromatic"))) + 12 * num(hijo(tr, "octave-change"));
          const ti = hijo(e, "time");
          if (ti && hijo(ti, "beats")) { const b = todos(ti, "beats").map((x) => txt(x).split("+").reduce((a, y) => a + Number(y), 0)), ty = todos(ti, "beat-type").map((x) => num(x, 4)), nuevo = [b[0], ty[0]];
            nominal = b.reduce((a, x, j) => a + (x * 4) / ty[j], 0); if (b[0] > 0 && ty[0] > 0) { if (!p.compas) p.compas = nuevo; else if (p.compas.join() !== nuevo.join()) p.dice.compas = true; } }
          const ke = hijo(e, "key"); if (ke && hijo(ke, "fifths")) { const q = num(hijo(ke, "fifths")), mo = txt(hijo(ke, "mode")); if (tonoDe !== null && tonoDe !== q) p.dice.tono = true; tonoDe ??= q; if (!p.tonalidad && !trans) { const l = mo === "minor" ? MENOR : mo === "major" ? MAYOR : null; if (l && l[q + 7]) p.tonalidad = `${l[q + 7]} ${mo === "minor" ? "menor" : "mayor"}`; } }
        } else if (e.n === "backup") t = Math.max(0, t - num(hijo(e, "duration")) / div);
        else if (e.n === "forward") { t += num(hijo(e, "duration")) / div; max = Math.max(max, t); }
        else if (e.n === "note") {
          if (hijo(e, "grace")) { p.dice.adornos++; continue; }
          const d = num(hijo(e, "duration")) / div; if (!hijo(e, "chord")) { onset = t; t += d; max = Math.max(max, t); }
          const pi = hijo(e, "pitch"); if (!pi || hijo(e, "cue") || !(d > 0)) continue;
          suena = Math.max(suena, onset + d); const [nl, b] = PASO[txt(hijo(pi, "step"))] || PASO.C, al = num(hijo(pi, "alter")), ta = todos(e, "tie").map((x) => x.a.type), de = dentro(hijo(e, "notations"), "fingering").map(txt).find((x) => /^[1-5]$/.test(x));
          c.notas.push({ i, p: num(hijo(e, "staff"), 1), t: onset, d, midi: 12 * (num(hijo(pi, "octave"), 4) + 1) + b + Math.round(al) + trans, ...(Math.abs(al) === 1 && !trans ? { nom: nl + (al > 0 ? "#" : "b") } : {}), ...(de ? { dedo: de } : {}), sigue: ta.includes("start"), viene: ta.includes("stop") });
        } else if (e.n === "barline") {
          const re = hijo(e, "repeat"), en = hijo(e, "ending");
          if (re && re.a.direction === "forward") c.desde = true;
          if (en && en.a.type === "start") casilla = (en.a.number || "").match(/\d+/g)?.map(Number) || null;
          if (casilla) c.casilla = casilla;
          if (re && re.a.direction === "backward") c.hasta = Math.max(2, Number(re.a.times) || 2);
          if (en && en.a.type !== "start") casilla = null;
        }
        if (e.n === "direction" || e.n === "sound") {
          const so = e.n === "sound" ? e : hijo(e, "sound"), a = so ? so.a : {}, ma = dentro(e, "rehearsal").map(txt).find(Boolean), mt = dentro(e, "metronome")[0];
          if (ma) c.marca ??= ma.replace(/[[\]]/g, "").slice(0, 30);
          let te = Number(a.tempo) || 0;
          if (!te && mt && hijo(mt, "per-minute")) te = (parseFloat((txt(hijo(mt, "per-minute")).match(/[\d.]+/) || [0])[0]) || 0) * (FIGURA[txt(hijo(mt, "beat-unit"))] || 1) * (hijo(mt, "beat-unit-dot") ? 1.5 : 1);
          if (te > 0) { if (!p.tempo) p.tempo = te; else if (Math.abs(p.tempo - te) > 1) p.dice.tempo = true; }
          if (a.dacapo === "yes") c.dc = true; if (a.dalsegno) c.ds = true; if (a.segno) c.segno = true; if (a.tocoda) c.aCoda = true; if (a.coda) c.coda = true; if (a.fine) c.fine = true;
        }
      }
      if (casilla) c.casilla = casilla;
      const irregular = k === 0 || me.a.implicit === "yes";
      if (max > nominal && suena <= nominal) max = nominal;   // silencios de más: algunos programas repiten el silencio de compás entero
      if (max > 0) c.largo = Math.max(c.largo, max); else c.vacio = Math.max(c.vacio || 0, nominal);   // lo que hay escrito manda: un compás partido por una repetición no siempre viene marcado
      c.nominal = nominal; if (irregular && max > 0 && max < nominal - 1e-6) c.corto = true;
    });
  });
  p.compases.forEach((c) => { if (!c.largo) c.largo = c.vacio || 4; });
  if (!p.compases.some((c) => c.notas.length)) throw new NoSeAbre("Esta partitura no tiene notas escritas.");
  p.repite = p.compases.some((c) => c.hasta || c.dc || c.ds);
  return p;
}

/** En qué orden se tocan los compases: repeticiones, casillas de 1.ª y 2.ª, D.C., D.S., Coda y Fine. */
export function ordenDe(cs, repeticiones = true) {
  const out = [];
  const maxCasilla = (i) => { let a = i, b = i; while (a > 0 && cs[a - 1].casilla) a--; while (b + 1 < cs.length && cs[b + 1].casilla) b++; return Math.max(...cs.slice(a, b + 1).flatMap((c) => c.casilla)); };
  let i = 0, ini = 0, vuelta = 1, salto = false;
  while (i < cs.length && out.length < 3000) {
    const c = cs[i];
    if (c.desde && i !== ini) { ini = i; vuelta = 1; }
    if (!c.casilla && i > 0 && cs[i - 1].casilla && i > ini) { ini = i; vuelta = 1; }   // salió de las casillas: lo que sigue es otra sección
    if (c.casilla && !c.casilla.includes(!repeticiones || salto ? maxCasilla(i) : vuelta)) { i++; continue; }
    out.push(i);
    if (repeticiones) {
      if (salto && c.fine) break;
      if (salto && c.aCoda) { const k = cs.findIndex((x, j) => x.coda && j > i); if (k >= 0) { i = k; salto = "coda"; continue; } }
      if (!salto && c.hasta) { if (vuelta < (c.casilla ? Math.max(c.hasta, maxCasilla(i)) : c.hasta)) { vuelta++; i = ini; continue; } vuelta = 1; ini = i + 1; }
      if (!salto && (c.dc || c.ds)) { const k = c.dc ? 0 : cs.findIndex((x) => x.segno); salto = true; if (k >= 0) { i = k; continue; } }
    }
    i++;
  }
  return out;
}

/** De dónde sale cada mano: un instrumento con dos pentagramas, o dos instrumentos de uno. → [{id, nombre, R:[i,p]|null, L:[i,p]|null}] */
export function fuentes(p) {
  const con = (i, q) => p.compases.some((c) => c.notas.some((n) => n.i === i && n.p === q)), out = [];
  p.instrumentos.forEach((ins, i) => {
    if (ins.pentagramas > 1 && con(i, 1) && con(i, 2)) out.push({ id: "i" + i, nombre: ins.nombre, R: [i, 1], L: [i, 2] });
    else { const q = [1, 2].find((x) => con(i, x)); if (q) { const fa = ins.claves[q] === "F"; out.push({ id: "i" + i, nombre: ins.nombre, R: fa ? null : [i, q], L: fa ? [i, q] : null }); } }
  });
  const solos = out.filter((x) => !(x.R && x.L));
  if (out.length === 2 && solos.length === 2) { const L = solos.find((x) => x.L), R = solos.find((x) => x.R && x !== L); out.unshift(L && R ? { id: "dos", nombre: `${R.nombre} + ${L.nombre}`, R: R.R, L: L.L } : { id: "dos", nombre: `${solos[0].nombre} + ${solos[1].nombre}`, R: solos[0].R || solos[0].L, L: solos[1].R || solos[1].L }); }
  return out;
}

/** Las notas de un pentagrama en el orden en que se tocan, con las ligaduras sumadas y sin la misma nota encima de sí misma. */
function mano(p, orden, inicio, de) {
  const out = [], abierta = new Map(); let t0 = inicio;
  for (const k of orden) {
    const c = p.compases[k];
    for (const n of c.notas.filter((x) => x.i === de[0] && x.p === de[1]).sort((a, b) => a.t - b.t || b.midi - a.midi)) {
      const t = t0 + n.t, v = n.viene && abierta.get(n.midi); let x;
      if (v && Math.abs(v.t + v.d - t) < 1e-6) { v.d += n.d; x = v; } else { x = { t, d: n.d, midi: n.midi, ...(n.nom ? { nom: n.nom } : {}), ...(n.dedo ? { dedo: n.dedo } : {}) }; out.push(x); }
      if (n.sigue) abierta.set(n.midi, x); else abierta.delete(n.midi);
    }
    t0 += c.largo;
  }
  out.sort((a, b) => a.t - b.t || b.midi - a.midi); const ult = new Map(), buenas = [];
  for (const n of out) { const u = ult.get(n.midi); if (u && Math.abs(u.t - n.t) < 1e-6) { u.d = Math.max(u.d, n.d); continue; } if (u && u.t + u.d > n.t + 1e-6) u.d = n.t - u.t; ult.set(n.midi, n); buenas.push(n); }
  return buenas;
}
/** Una sola voz: en cada momento, la nota más aguda. */
export function melodia(notas) {
  const out = [];
  for (const n of notas) { const u = out[out.length - 1]; if (u && Math.abs(u.t - n.t) < 1e-6) continue; if (u && u.t + u.d > n.t + 1e-6) { if (u.midi > n.midi) continue; u.d = n.t - u.t; } out.push({ ...n }); }
  return out;
}
const cerrar = (l, oct) => l.map((n) => { const t = r4(n.t); return { ...n, t, d: r4(r4(n.t + n.d) - t), midi: n.midi + 12 * oct }; });

/** La octava en la que más notas entran en el teclado. Como está escrita, salvo que correrla sirva de verdad (3 % de las notas por octava): una nota suelta no corre todo. `rango` = {R:[min,max], L:[min,max]}. */
export function octavaQueEntra(R, L, rango) {
  const total = R.length + L.length;
  const fuera = (o) => 0.03 * total * Math.abs(o) + ["R", "L"].reduce((s, m) => s + (m === "R" ? R : L).filter((n) => n.midi + 12 * o < rango[m][0] || n.midi + 12 * o > rango[m][1]).length, 0);
  return [0, -1, 1, -2, 2].reduce((a, o) => (fuera(o) < fuera(a) ? o : a), 0);
}

/** La partitura → los campos del editor. opciones: { fuente, manos: "dos"|"R"|"L", octava (null = la que entra), desde, hasta (compases, de 1 en adelante), repeticiones, rango }. */
export function formularioDePartitura(p, o = {}) {
  const fs = fuentes(p), fu = fs.find((x) => x.id === o.fuente) || fs[0], posibles = fu.R && fu.L ? ["dos", "R", "L"] : fu.R ? ["R"] : ["L"], manos = posibles.includes(o.manos) ? o.manos : posibles[0];
  const n = p.compases.length, desde = Math.min(n, Math.max(1, o.desde || 1)), hasta = Math.min(n, Math.max(desde, o.hasta || n)), rep = o.repeticiones !== false;
  const orden = ordenDe(p.compases, rep).filter((k) => k >= desde - 1 && k <= hasta - 1), avisos = [];
  const pri = p.compases[orden[0]], inicio = pri && pri.corto ? pri.nominal - pri.largo : 0;   // una anacrusa: silencio adelante, para que los tiempos fuertes caigan en su lugar
  let R = manos === "L" ? [] : mano(p, orden, inicio, fu.R), L = manos === "R" ? [] : mano(p, orden, inicio, fu.L);
  const octava = o.octava ?? (o.rango ? octavaQueEntra(R, L, o.rango) : 0);
  const usa = manos === "dos" && (!R.length || !L.length) ? (R.length ? "R" : "L") : manos;   // en ese tramo hay una mano sola
  if (usa !== "dos") { const x = usa === "R" ? R : L, m = melodia(x); if (m.length < x.length) avisos.push("Con una mano sola se practica de a una nota: quedó la más aguda de cada momento."); if (usa === "R") R = m; else L = m; }
  R = cerrar(R, octava); L = cerrar(L, octava);
  const valen = (l) => l.filter((x) => x.midi >= 24 && x.midi <= 108), fuera = R.length + L.length - valen(R).length - valen(L).length;
  if (fuera) { R = valen(R); L = valen(L); avisos.push(`Quedaron afuera ${fuera} notas demasiado graves o agudas para el bandoneón.`); }
  const partes = []; let t = inicio; const veces = {}, guia = usa === "L" ? L : R;
  for (const k of orden) { const c = p.compases[k]; if (c.marca) { const v = (veces[c.marca] = (veces[c.marca] || 0) + 1), nom = /^[A-Z0-9]{1,2}$/i.test(c.marca) ? "Parte " + c.marca : c.marca; partes.push({ nombre: v > 1 ? `${nom} (${v})` : nom, t: r4(t) }); } t += c.largo; }
  const buenas = partes.filter((x, i) => guia.some((y) => y.t >= x.t - 1e-6 && y.t < (partes[i + 1] ? partes[i + 1].t : Infinity) - 1e-6)).slice(0, 40);
  const d = p.dice, tempo = Math.min(299, Math.max(21, Math.round(p.tempo || 80)));
  if (!p.tempo) avisos.push("La partitura no dice el tempo: puse 80.");
  if (d.tempo) avisos.push("La partitura cambia de tempo: quedó el primero.");
  if (d.compas) avisos.push("La partitura cambia de compás: las notas están bien, pero el metrónomo sigue el primero.");
  if (d.adornos) avisos.push("Los adornos chiquitos no se cargan.");
  return { avisos, fuente: fu.id, manos, posibles, octava, desde, hasta, repeticiones: rep, compases: orden.length, cuantas: { R: R.length, L: L.length },
    f: { titulo: p.titulo.slice(0, 120), autor: p.autor.slice(0, 120), credito: "", tonalidad: d.tono ? "" : p.tonalidad, tempo: String(tempo), compas: (p.compas || [4, 4]).join("/"), mano: usa, texto: notasATexto(guia, buenas), textoIzq: usa === "dos" ? notasATexto(L) : "" } };
}
/** Lo mismo, pero achicado para que entre en una canción: primero sin repeticiones y después con menos compases. */
export function abrirEntera(p, o = {}, tope = { R: 400, L: 600 }) {
  const entra = (x) => (x.manos === "dos" ? x.cuantas.R <= tope.R && x.cuantas.L <= tope.L : x.cuantas.R + x.cuantas.L <= tope.R);
  let x = formularioDePartitura(p, o); if (entra(x)) return x;
  const avisos = [];
  if (p.repite && x.repeticiones) { x = formularioDePartitura(p, { ...o, repeticiones: false }); avisos.push("Es larga: la abrí sin las repeticiones."); }
  if (!entra(x)) { let a = x.desde, b = x.hasta; while (a < b) { const m = Math.ceil((a + b) / 2); if (entra(formularioDePartitura(p, { ...o, repeticiones: x.repeticiones, hasta: m }))) a = m; else b = m - 1; }
    x = formularioDePartitura(p, { ...o, repeticiones: x.repeticiones, hasta: a }); avisos.push(`No entra entera: van los compases ${x.desde} a ${x.hasta}. El resto se puede cargar como otra canción.`); }
  return { ...x, avisos: [...avisos, ...x.avisos] };
}
