// texto-1 (7-dic-2026) — una canción escrita como TEXTO (para cargarla o corregirla a mano) y los dedos de un ejercicio escritos como texto.
// Lógica pura (sin pantalla ni base): la usan el editor de canciones y la Práctica guiada; la prueba es pruebas/contenido.mjs.
//
// Cada nota se escribe «Nombre Octava : duración [@ dedo]»; las duraciones van en TIEMPOS (la negra vale 1) y las notas van una tras otra:
//   Re4:3 Fa#4:1@2 Sol4:3 Mib4:1       (Re negra con puntillo y media, Fa sostenido, …)
//   Re4:1/3 Mi4:1/3 Fa4:1/3             un tresillo (la duración puede ser una fracción)
//   R:2                                 un silencio de dos tiempos
//   [Estrofa_1] Re4:1 …  [Estribillo] …   una parte (tanda, estrofa): se practica sola o la canción entera; «_» vale espacio
//   Do3+Mi3+Sol3:2                      un acorde (sólo en una canción a dos manos)
//   … // …                              otra voz de la misma mano, desde el principio (sólo a dos manos)
// Nombres en castellano (Do Re Mi Fa Sol La Si) con # o b (también ♯ ♭); Do4 = el do central (midi 60). El dedo es 1 a 5, o «1/2» si vale uno u otro.

import { validar } from "../bandoneon/cancion.js";

const BASE = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };
const NOMBRES = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
const LETRA = { 0: "Do", 2: "Re", 4: "Mi", 5: "Fa", 7: "Sol", 9: "La", 11: "Si" };
export const DEDO_RE = /^[1-5](\/[1-5])?$/;
const NOTA_RE = /^(do|re|mi|fa|sol|la|si)([#b♯♭]?)(-?\d)(?::([\d.,/]+))?(?:@(\S+))?$/i;
const PARTE_RE = /^\[([^\]]{1,40})\]$/;   // «[Estrofa_1]»: empieza una parte (tanda) de la canción; el «_» es un espacio
const SILENCIO_RE = /^(?:r|-)(?::([\d.,/]+))?$/i;
const redondear = (x) => Math.round(x * 10000) / 10000;
const numero = (s) => { const f = /^(\d+)\/(\d+)$/.exec(String(s).trim()); return f ? Number(f[1]) / Number(f[2]) : Number(String(s).replace(",", ".")); };
// Los tresillos (1/3 de tiempo) no son un decimal justo: se escriben como fracción, el reloj corre exacto y lo guardado termina donde empieza lo que sigue (partitura-1, 28-dic-2026)
const hastaDe = (t, d) => redondear(redondear(t + d) - redondear(t));
const escribir = (d) => { if (Math.abs(d * 16 - Math.round(d * 16)) < 1e-6) return String(redondear(d)); const q = [3, 6, 12, 24, 5, 10, 20, 7, 14, 28, 32, 48, 64].find((x) => Math.round(d * x) > 0 && Math.abs(d - Math.round(d * x) / x) < 1.1e-4); return q ? Math.round(d * q) + "/" + q : String(redondear(d)); };

/** Un nombre escrito («Fa#4», «Mib3») → su altura midi y cómo se escribe (nom, sólo si lleva alteración). */
export function leerNota(nombre) {
  const m = /^(do|re|mi|fa|sol|la|si)([#b♯♭]?)(-?\d)$/i.exec(String(nombre).trim());
  if (!m) return null;
  const letra = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), alt = m[2] === "#" || m[2] === "♯" ? 1 : m[2] ? -1 : 0;
  const midi = 12 * (Number(m[3]) + 1) + BASE[m[1].toLowerCase()] + alt;
  return { midi, nom: alt ? letra + (alt > 0 ? "#" : "b") : undefined };
}

/** El texto de una canción → { notas, partes, errores }. Cada error dice qué pieza no se entendió. `partes` = [{nombre, t}] (donde empieza cada tanda marcada con «[Nombre]»). */
export function textoANotas(texto) {
  const notas = [], partes = [], errores = [];
  let t = 0, voces = 1;
  for (const pieza of String(texto || "").split(/[\s;]+/).filter(Boolean)) {
    if (pieza === "//") { voces++; t = 0; continue; }
    if (/^[^:@]+\+/.test(pieza)) {   // un acorde: varias alturas con la misma duración
      const m = /^([^:@]+)(:[\d.,/]+)?$/.exec(pieza), as = m ? m[1].split("+").map(leerNota) : [null], d = m && m[2] ? numero(m[2].slice(1)) : 1;
      if (as.some((x) => !x) || !(d > 0) || !Number.isFinite(d)) { errores.push(`«${pieza}» no se entiende (un acorde se escribe Do3+Mi3+Sol3:2, sin dedo)`); continue; }
      for (const a of as) notas.push({ t: redondear(t), d: hastaDe(t, d), midi: a.midi, ...(a.nom ? { nom: a.nom } : {}) });
      t += d; continue;
    }
    const pa = PARTE_RE.exec(pieza);
    if (pa) { partes.push({ nombre: pa[1].replace(/_/g, " ").trim() || "Parte", t: redondear(t) }); continue; }
    const s = SILENCIO_RE.exec(pieza);
    if (s) { const d = s[1] === undefined ? 1 : numero(s[1]); if (!(d > 0) || !Number.isFinite(d)) errores.push(`«${pieza}»: el silencio no dura`); else t += d; continue; }
    const m = NOTA_RE.exec(pieza);
    if (!m) { errores.push(`«${pieza}» no se entiende (se escribe Re4:1, Fa#4:0.5@2 o R:1)`); continue; }
    const d = m[4] === undefined ? 1 : numero(m[4]);
    if (!(d > 0) || !Number.isFinite(d)) { errores.push(`«${pieza}»: la duración tiene que ser mayor que cero`); continue; }
    if (m[5] !== undefined && !DEDO_RE.test(m[5])) { errores.push(`«${pieza}»: el dedo es 1 a 5 (o «1/2»)`); continue; }
    const letra = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), alt = m[2] === "#" || m[2] === "♯" ? 1 : m[2] ? -1 : 0;
    const midi = 12 * (Number(m[3]) + 1) + BASE[m[1].toLowerCase()] + alt;
    notas.push({ t: redondear(t), d: hastaDe(t, d), midi, ...(alt ? { nom: letra + (alt > 0 ? "#" : "b") } : {}), ...(m[5] ? { dedo: m[5] } : {}) });
    t += d;
  }
  if (voces > 1) { notas.sort((a, b) => a.t - b.t); partes.sort((a, b) => a.t - b.t); }
  partes.forEach((p, i) => { const hasta = i + 1 < partes.length ? partes[i + 1].t : Infinity; if (!notas.some((n) => n.t >= p.t - 1e-6 && n.t < hasta - 1e-6)) errores.push(`la parte «${p.nombre}» no tiene notas`); });
  if (partes.length > 40) errores.push("Una canción puede tener hasta 40 partes.");
  return { notas, partes, errores };
}

/** El nombre con que se escribe una nota (con su octava): usa la ortografía de la partitura (nom) y si no, sostenidos. */
export function nombreDeNota(n) {
  if (n.nom) {
    const m = /^(Do|Re|Mi|Fa|Sol|La|Si)([#b]?)$/.exec(n.nom);
    if (m) {
      const alt = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0, base = BASE[m[1].toLowerCase()];
      return m[1] + m[2] + ((n.midi - alt - base) / 12 - 1);
    }
  }
  return NOMBRES[((n.midi % 12) + 12) % 12] + (Math.floor(n.midi / 12) - 1);
}

/** Las notas de una canción → el mismo texto, con los silencios entre notas. */
export function notasATexto(notas, partes = []) {
  const voces = [];   // cada voz es una fila sin superposiciones; lo que arranca y termina junto es un acorde
  for (const n of notas || []) {
    const v = voces.find((x) => { const u = x[x.length - 1]; return (Math.abs(u.t - n.t) < 1e-6 && Math.abs(u.d - n.d) < 1e-6) || u.t + u.d <= n.t + 1e-6; });
    if (!v) voces.push([{ t: n.t, d: n.d, ns: [n] }]);
    else { const u = v[v.length - 1]; if (Math.abs(u.t - n.t) < 1e-6) u.ns.push(n); else v.push({ t: n.t, d: n.d, ns: [n] }); }
  }
  return voces.map((v, i) => vozATexto(v, i ? [] : partes)).join(" // ");
}
function vozATexto(notas, partes) {
  const out = [], ps = [...(partes || [])].sort((a, b) => a.t - b.t); let fin = 0, ip = 0;
  for (const n of notas || []) {
    while (ip < ps.length && ps[ip].t <= n.t + 1e-6) {   // una parte que empieza en el silencio antes de esta nota (o justo en ella)
      const p = ps[ip++];
      if (p.t - fin > 1e-6) { out.push("R:" + escribir(p.t - fin)); fin = p.t; }
      out.push("[" + String(p.nombre).trim().replace(/\s+/g, "_") + "]");
    }
    if (n.t - fin > 1e-6) out.push("R:" + escribir(n.t - fin));
    out.push(n.ns.map(nombreDeNota).join("+") + ":" + escribir(n.d) + (n.ns.length === 1 && n.ns[0].dedo ? "@" + n.ns[0].dedo : ""));
    fin = n.t + n.d;
  }
  return out.join(" ");
}

/** «4/4», «6/8», «2» → [4, 4] (o null si no se entiende). */
export function leerCompas(s) {
  const m = /^\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*$/.exec(String(s));
  return m && Number(m[1]) > 0 && Number(m[2]) > 0 ? [Number(m[1]), Number(m[2])] : null;
}

/** Lo que escribe la persona en el editor → { c, errores }. `c` es la canción lista para guardar (sin dueño ni fechas) o null si algo está mal. */
export function cancionDeFormulario(f) {
  const errores = [];
  const titulo = String(f.titulo || "").trim();
  if (!titulo) errores.push("Falta el título.");
  const tempo = numero(f.tempo);
  if (!(tempo > 20 && tempo < 300)) errores.push("El tempo tiene que estar entre 21 y 299 negras por minuto.");
  const compas = leerCompas(f.compas);
  if (!compas) errores.push("El compás se escribe así: 4/4, 3/4, 2/4, 6/8…");
  const dos = f.mano === "dos";   // dosmanos-1: `texto` es la derecha y `textoIzq` la izquierda
  if (!dos && !["L", "R"].includes(f.mano)) errores.push("Elegí la mano.");
  const { notas, partes, errores: malas } = textoANotas(f.texto);
  errores.push(...malas.slice(0, 5));
  if (malas.length > 5) errores.push(`…y ${malas.length - 5} piezas más sin entender.`);
  const izq = dos ? textoANotas(f.textoIzq) : { notas: [], partes: [], errores: [] };
  errores.push(...izq.errores.slice(0, 5).map((e) => "Izquierda: " + e));
  if (dos && !izq.notas.length && !izq.errores.length) errores.push("Escribí al menos una nota de la mano izquierda.");
  if (izq.partes.length) errores.push("Las partes se marcan sólo en la mano derecha.");
  if (izq.notas.length > 600) errores.push("La mano izquierda puede tener hasta 600 notas.");
  if (!notas.length && !malas.length) errores.push("Escribí al menos una nota.");
  if (notas.length > 400) errores.push("Una canción puede tener hasta 400 notas.");
  if (errores.length) return { c: null, errores };
  const c = { titulo: titulo.slice(0, 120), autor: String(f.autor || "").trim().slice(0, 120), credito: String(f.credito || "").trim().slice(0, 400),
    tonalidad: String(f.tonalidad || "").trim().slice(0, 40), tempo: Math.round(tempo), compas, mano: dos ? "R" : f.mano, notas, ...(dos ? { izq: izq.notas } : {}), ...(partes.length ? { partes } : {}) };
  const mal = validar({ ...c, id: "x" });
  return mal.length ? { c: null, errores: mal } : { c, errores: [] };
}

/** Una canción guardada → los campos del editor. */
export const formularioDeCancion = (c) => ({ titulo: c.titulo || "", autor: c.autor || "", credito: c.credito || "", tonalidad: c.tonalidad || "", tempo: String(c.tempo || 80),
  compas: (c.compas || [4, 4]).join("/"), mano: c.izq && c.izq.length ? "dos" : c.mano || "R", texto: notasATexto(c.notas, c.partes), textoIzq: notasATexto(c.izq || []) });

// ─── Los dedos de un ejercicio de la Práctica guiada ───
/** «2 1 2 3 1/2 -» → ["2", "1", "2", "3", "1/2", ""] (el «-» es un paso sin dedo) y los que no valen. */
export function leerDedos(texto) {
  const out = [], malos = [];
  for (const p of String(texto || "").split(/\s+/).filter(Boolean)) {
    if (p === "-" || p === "_") out.push("");
    else if (DEDO_RE.test(p)) out.push(p);
    else malos.push(p);
  }
  return { dedos: out, malos };
}
export const dedosATexto = (lista) => (lista || []).map((d) => d || "-").join(" ");

/** Pone en cada paso de un ejercicio el dedo del mapa (id del ejercicio → texto). Lo que el profesor ya escribió en la tarea manda sobre el mapa. */
export function conDigitacion(ej, mapa) {
  const txt = ej && mapa && mapa[ej.id];
  if (!txt) return ej;
  const { dedos } = leerDedos(txt);
  return { ...ej, pasos: ej.pasos.map((p, i) => (dedos[i] && p.notas.length === 1 && !p.notas[0].dedo ? { ...p, notas: [{ ...p.notas[0], dedo: dedos[i] }] } : p)) };
}
/** Los dedos que tiene hoy un ejercicio, en el mismo orden de sus pasos (para llenar el editor). */
export const dedosDeEjercicio = (ej) => (ej ? ej.pasos.map((p) => (p.notas.length === 1 && p.notas[0].dedo) || "") : []);
