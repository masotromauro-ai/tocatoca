// acordeon-1 (7-dic-2026) — el ACORDEÓN A PIANO: la transposición de las herramientas del bandoneón a un acordeón a piano chico (experimental).
// Mauro, 7-dic-2026: «BandoMaps incluirá una sección para el acordeón a piano pequeño… en la que se hará la transposición de todas las mismas
// herramientas que se utilizan para el bandoneón, en un desarrollo paralelo… en una etapa experimental, pero que será una fuerte base del
// aprendizaje y de las experiencias musicales». Lógica PURA (sin pantalla ni base): la usa features/acordeon/ y la prueba pruebas/acordeon.mjs.
//
// Lo que se toma del bandoneón, sin copiarlo: los colores de cada nota (`nc` de shared/teoria/color.js, la paleta del manual), las canciones
// (el mismo texto y la misma lista: shared/canciones/), la forma de practicar de la Práctica guiada (se ilumina lo que hay que tocar y se espera
// el toque; un error no avanza y se anota) y la medición del avance (`medir`, el mismo resumen por día). Lo que es propio del acordeón vive acá:
//   · la mano DERECHA es un teclado de piano (cada tecla, una nota; no hay fuelle que cambie la nota);
//   · la mano IZQUIERDA son los BAJOS Stradella: columnas por quintas y filas de bajo, acorde mayor, menor y séptima.
// El modelo exacto del instrumento (cuántas teclas, desde qué nota, cuántos bajos) se elige en la pantalla: son modelos comunes de acordeones
// chicos y se corrigen acá si el instrumento real es otro.

import { partesDe } from "../bandoneon/cancion.js";

export const VERSION = "acordeon-8";   // acordeon-8 (9-dic-2026): la mano izquierda de la canción (`acordes`, `izquierdaDe`) ·   // acordeon-7 (8-dic-2026): 🎧 con la grabación detrás (`desde` en `prepAcordeon`; shared/audio/acompanamiento.js) · acordeon-6 (8-dic-2026): la CASCADA, como en Canciones del bandoneón: barras que bajan sobre cada tecla con la duración de la nota (`geometriaTeclado`, `prepAcordeon`, `prepEjercicio`)
// acordeon-4 (8-dic-2026): se llega desde la pestaña Canciones con «🪗 Acordeón» (la misma canción y parte)
// acordeon-3 (8-dic-2026): una canción se practica también por PARTES (`partesEnAcordeon`), como en la pestaña Canciones
// acordeon-2 (8-dic-2026): el instrumento real de la casa (17 teclas de Do a Mi, 8 bajos) como modelo inicial, la meta de minutos por día, «mi canción» y el avance guardado en la cuenta

const NOMBRES = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Lab", "La", "Sib", "Si"];
const INGLES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const NEGRAS = new Set([1, 3, 6, 8, 10]);
export const pcDe = (midi) => ((midi % 12) + 12) % 12;
export const nombreNota = (midi) => NOMBRES[pcDe(midi)];
export const nombreConOctava = (midi) => NOMBRES[pcDe(midi)] + (Math.floor(midi / 12) - 1);
/** El nombre en inglés que entiende la paleta (`nc`) y el sonido (`playTone`). */
export const ingles = (pc) => INGLES[((pc % 12) + 12) % 12];

/** Modelos comunes de acordeón a piano chico. `desde` es la tecla más grave (midi); `teclas` cuenta blancas y negras. */
export const MODELOS = {
  "17-8-do": { etiqueta: "17 teclas (Do a Mi) · 8 bajos", desde: 60, teclas: 17, bajos: 8 },   // Do4 a Mi5: el de la casa (foto del 8-dic-2026, teclas rotuladas Do…Mi)
  "17-8": { etiqueta: "17 teclas · 8 bajos", desde: 65, teclas: 17, bajos: 8 },     // Fa4 a La5
  "22-8": { etiqueta: "22 teclas · 8 bajos", desde: 55, teclas: 22, bajos: 8 },     // Sol3 a Mi5
  "25-12": { etiqueta: "25 teclas · 12 bajos", desde: 55, teclas: 25, bajos: 12 },  // Sol3 a Sol5
  "26-48": { etiqueta: "26 teclas · 48 bajos", desde: 55, teclas: 26, bajos: 48 },  // Sol3 a La5
  "30-60": { etiqueta: "30 teclas · 60 bajos", desde: 53, teclas: 30, bajos: 60 },  // Fa3 a La#5
};
export const MODELO_INICIAL = "17-8-do";
export const modeloDe = (id) => MODELOS[id] || MODELOS[MODELO_INICIAL];

/** Las teclas de la mano derecha, de la más grave a la más aguda. */
/** Dónde está cada tecla, en % del ancho del teclado: { midi, pc, negra, x, w }. Las negras van encima, entre dos blancas. La usan el dibujo del
 *  teclado y la cascada (así cada barra cae justo sobre su tecla). */
export function geometriaTeclado(modelo) {
  const teclas = teclado(modelo), ancho = 100 / teclas.filter((t) => !t.negra).length;
  let i = -1;
  return teclas.map((t) => { if (!t.negra) i++; return { ...t, x: t.negra ? (i + 1) * ancho - ancho * 0.32 : i * ancho, w: t.negra ? ancho * 0.64 : ancho }; });
}

export function teclado(modelo) {
  const m = typeof modelo === "string" ? modeloDe(modelo) : modelo;
  return Array.from({ length: m.teclas }, (_, i) => { const midi = m.desde + i; return { midi, pc: pcDe(midi), negra: NEGRAS.has(pcDe(midi)), nombre: nombreConOctava(midi) }; });
}

// ── Los bajos Stradella ──────────────────────────────────────────────────────
const QUINTAS = [1, 8, 3, 10, 5, 0, 7, 2, 9, 4, 11, 6];   // Reb Lab Mib Sib Fa DO Sol Re La Mi Si Fa#: el orden del teclado de bajos
const FILAS = { bajo: { etiqueta: "", sufijo: "", int: [0] }, M: { etiqueta: "M", sufijo: "", int: [0, 4, 7] }, m: { etiqueta: "m", sufijo: "m", int: [0, 3, 7] },
  7: { etiqueta: "7", sufijo: "7", int: [0, 4, 10] }, dis: { etiqueta: "dis", sufijo: "°", int: [0, 3, 6] } };
const FORMA_BAJOS = { 8: [4, ["bajo", "M"]], 12: [6, ["bajo", "M"]], 24: [8, ["bajo", "M", "m"]], 32: [8, ["bajo", "M", "m", "7"]], 48: [12, ["bajo", "M", "m", "7"]], 60: [12, ["bajo", "M", "m", "7", "dis"]] };
/** Columnas y filas de los bajos de un modelo: columnas por quintas, centradas en Do. */
export function bajos(modelo) {
  const m = typeof modelo === "string" ? modeloDe(modelo) : modelo;
  const [cols, filas] = FORMA_BAJOS[m.bajos] || FORMA_BAJOS[8];
  const iDo = QUINTAS.indexOf(0), desde = Math.max(0, Math.min(QUINTAS.length - cols, iDo - Math.floor((cols - 1) / 2)));
  const raices = QUINTAS.slice(desde, desde + cols);
  return { raices, filas, botones: filas.flatMap((f) => raices.map((r) => ({ id: f + ":" + r, fila: f, raiz: r, pcs: FILAS[f].int.map((x) => (r + x) % 12), nombre: NOMBRES[r] + (f === "bajo" ? "" : FILAS[f].sufijo || "M") }))) };
}
export const nombreBajo = (id) => { const [f, r] = String(id).split(":"); const fila = FILAS[f]; return fila ? NOMBRES[Number(r)] + (f === "bajo" ? " (bajo)" : f === "M" ? " mayor" : f === "m" ? " menor" : f === "7" ? "7" : "°") : id; };

// ── Los ejercicios, por niveles (se abren a medida que avanza) ──────────────
// Un paso: { mano: "R", midi, dedo? } o { mano: "L", bajo: "<fila>:<raíz>" }. Lo que el instrumento no tiene se saltea (no se inventa).
const R = (base, intervalos, dedos) => intervalos.map((x, i) => ({ mano: "R", midi: base + x, ...(dedos ? { dedo: String(dedos[i]) } : {}) }));
const L = (ids) => ids.map((b) => ({ mano: "L", bajo: b }));
const ida_vuelta = (a) => [...a, ...a.slice(0, -1).reverse()];
export const NIVELES = ["Primeros sonidos", "Cinco dedos", "Escalas y arpegios", "Bajo y acorde", "Las dos manos"];
export function catalogo() {
  const C4 = 60, G3 = 55, F4 = 65;
  return [
    { id: "do-central", nivel: 1, titulo: "¿Dónde está el Do?", texto: "Tocá el Do, que es azul. Después el Do más agudo.", pasos: [...R(C4, [0, 0, 12, 12, 0], [1, 1, 1, 1, 1])] },
    { id: "do-re-mi", nivel: 1, titulo: "Do, Re, Mi", texto: "Tres dedos, tres colores: azul, verde y marrón.", pasos: R(C4, [0, 2, 4, 2, 0, 2, 4, 4, 4], [1, 2, 3, 2, 1, 2, 3, 3, 3]) },
    { id: "bajo-do", nivel: 1, titulo: "El bajo de Do", texto: "Con la mano izquierda: el botón del bajo de Do, cuatro veces, parejo.", pasos: L(["bajo:0", "bajo:0", "bajo:0", "bajo:0"]) },
    { id: "cinco-do", nivel: 2, titulo: "Cinco dedos en Do", texto: "Un dedo para cada tecla: Do Re Mi Fa Sol y de vuelta.", pasos: ida_vuelta(R(C4, [0, 2, 4, 5, 7], [1, 2, 3, 4, 5])) },
    { id: "cinco-sol", nivel: 2, titulo: "Cinco dedos en Sol", texto: "La misma forma de la mano, empezando en Sol (amarillo).", pasos: ida_vuelta(R(G3 + 12, [0, 2, 4, 5, 7], [1, 2, 3, 4, 5])) },
    { id: "cinco-fa", nivel: 2, titulo: "Cinco dedos en Fa", texto: "Empezando en Fa; ojo con el Sib (rosa), que es una tecla negra.", pasos: ida_vuelta(R(F4, [0, 2, 4, 5, 7], [1, 2, 3, 4, 5])) },
    { id: "escala-do", nivel: 3, titulo: "Escala de Do mayor", texto: "Con el paso del pulgar después del Mi.", pasos: ida_vuelta(R(C4, [0, 2, 4, 5, 7, 9, 11, 12], [1, 2, 3, 1, 2, 3, 4, 5])) },
    { id: "escala-sol", nivel: 3, titulo: "Escala de Sol mayor", texto: "Tiene un Fa# (la tecla negra crema).", pasos: ida_vuelta(R(G3, [0, 2, 4, 5, 7, 9, 11, 12], [1, 2, 3, 1, 2, 3, 4, 5])) },
    { id: "arpegio-do", nivel: 3, titulo: "Arpegio de Do", texto: "Do, Mi, Sol y el Do de arriba: el acorde de Do, de a una nota.", pasos: ida_vuelta(R(C4, [0, 4, 7, 12], [1, 2, 3, 5])) },
    { id: "vals-do", nivel: 4, titulo: "Bajo y acorde: vals en Do", texto: "Bajo, acorde, acorde (un, dos, tres), dos veces.", pasos: L(["bajo:0", "M:0", "M:0", "bajo:0", "M:0", "M:0"]) },
    { id: "do-sol", nivel: 4, titulo: "Do y Sol", texto: "Bajo y acorde de Do, después de Sol: el botón de al lado.", pasos: L(["bajo:0", "M:0", "bajo:7", "M:7", "bajo:0", "M:0"]) },
    { id: "do-fa-sol", nivel: 4, titulo: "Do, Fa y Sol", texto: "Los tres acordes de muchas canciones.", pasos: L(["bajo:0", "M:0", "bajo:5", "M:5", "bajo:7", "M:7", "bajo:0", "M:0"]) },
    { id: "juntas-do", nivel: 5, titulo: "Mi primera canción con bajo", texto: "Un bajo con la izquierda y, después, la melodía con la derecha.", pasos: [...L(["bajo:0"]), ...R(C4, [0, 2, 4], [1, 2, 3]), ...L(["bajo:7"]), ...R(C4, [5, 4, 2], [4, 3, 2]), ...L(["bajo:0"]), ...R(C4, [0], [1])] },
  ];
}
/** ¿El instrumento tiene este paso? */
export function tienePaso(paso, modelo) {
  if (paso.mano === "R") return teclado(modelo).some((t) => t.midi === paso.midi);
  return bajos(modelo).botones.some((b) => b.id === paso.bajo);
}
/** Los ejercicios que este instrumento puede tocar enteros (si se puede, corriendo la mano una octava). */
export function ejerciciosPara(modelo) {
  const out = [];
  for (const e of catalogo()) {
    let pasos = null;
    for (const k of [0, 12, -12, 24]) {
      const p = e.pasos.map((x) => (x.mano === "R" ? { ...x, midi: x.midi + k } : x));
      if (p.every((x) => tienePaso(x, modelo))) { pasos = p; break; }
    }
    if (pasos) out.push({ ...e, pasos });
  }
  return out;
}
/** ¿Es este toque el que pide el paso? En la derecha, la tecla exacta; en la izquierda, el botón exacto. */
export const juzgar = (paso, toque) => (paso.mano === "R" ? toque.mano === "R" && toque.midi === paso.midi : toque.mano === "L" && toque.bajo === paso.bajo);
/** La nota (0–11) de un paso, para el color y para medir qué notas cuestan. */
export const pcDePaso = (paso) => (paso.mano === "R" ? pcDe(paso.midi) : Number(String(paso.bajo).split(":")[1]));

// ── Cómo avanza: se abre según su evolución ─────────────────────────────────
// Una vuelta es LIMPIA con a lo sumo un error. Un ejercicio está DOMINADO con 3 vueltas limpias. Un nivel se abre cuando todos los ejercicios del
// anterior (los que este instrumento tiene) tienen al menos una vuelta limpia. `hechos` = { [id]: { limpias, vueltas } } (lo guarda el teléfono).
export const LIMPIA_MAX_ERRORES = 1, DOMINADO = 3;
export function anotarVuelta(hechos, id, errores) {
  const h = { ...(hechos || {}) }, x = { limpias: 0, vueltas: 0, ...(h[id] || {}) };
  x.vueltas++; if (errores <= LIMPIA_MAX_ERRORES) x.limpias++;
  h[id] = x; return h;
}
export function nivelAbierto(ejercicios, hechos) {
  let abierto = 1;
  for (let n = 1; n < NIVELES.length; n++) {
    const del = ejercicios.filter((e) => e.nivel === n);
    if (del.length && del.every((e) => ((hechos || {})[e.id] || {}).limpias >= 1)) abierto = n + 1; else break;
  }
  return abierto;
}
/** Lo que conviene practicar ahora: el primer ejercicio abierto que todavía no está dominado. */
export function siguiente(ejercicios, hechos) {
  const abierto = nivelAbierto(ejercicios, hechos);
  return ejercicios.find((e) => e.nivel <= abierto && (((hechos || {})[e.id] || {}).limpias || 0) < DOMINADO) || null;
}

// ── Las canciones del sitio, en el acordeón ─────────────────────────────────
/** Una canción (las mismas de la pestaña Canciones: {notas:[{t,d,midi,dedo?}], tempo}) → los pasos para la mano derecha, corrida de octava si
 *  hace falta para que entre en el teclado. Devuelve { pasos, corrimiento (semitonos), faltan (cuántas notas no entran) }. */
export function cancionEnAcordeon(c, modelo) {
  const tec = new Set(teclado(modelo).map((t) => t.midi)), notas = (c && c.notas) || [];
  let mejor = null;
  for (const k of [0, -12, 12, -24, 24, -36, 36]) {
    const faltan = notas.filter((n) => !tec.has(n.midi + k)).length;
    if (!mejor || faltan < mejor.faltan) mejor = { k, faltan };
    if (!faltan) break;
  }
  if (!mejor) return { pasos: [], corrimiento: 0, faltan: 0 };
  return { corrimiento: mejor.k, faltan: mejor.faltan,
    pasos: notas.filter((n) => tec.has(n.midi + mejor.k)).map((n) => ({ mano: "R", midi: n.midi + mejor.k, t: n.t, d: n.d, ...(n.dedo ? { dedo: String(n.dedo) } : {}) })) };
}

/** Las partes de una canción ([Estrofa_1]…, `partesDe` de la pestaña Canciones), cada una con sus pasos: la octava se elige sobre la canción ENTERA y la parte
 *  se recorta después, así se toca igual que dentro de la canción. [] si no tiene partes. */
export function partesEnAcordeon(c, modelo) {
  const r = cancionEnAcordeon(c, modelo);
  return partesDe(c).map((p) => ({ nombre: p.nombre, pasos: r.pasos.filter((x) => x.t >= p.desde - 1e-6 && x.t < p.hasta - 1e-6) })).filter((p) => p.pasos.length);
}

// ── La mano izquierda de una canción (acordes-1, 9-dic-2026, Mauro: «complementar la propuesta musical con los acompañamientos básicos para el bajo y tener la
// configuración de la otra mano en el mismo tiempo») ──
// La canción de la base puede traer `acordes: [{ t, d, r, f }]` (t y d en tiempos desde el principio; r = raíz 0–11; f = fila del botón: "M", "m", "7"…).
// De ahí sale el patrón básico de bajo y acorde (`izquierdaDe`): en 4/4 bajo–acorde–bajo–acorde, en 3/4 bajo–acorde–acorde. Un botón que el modelo no tiene se saltea.
const MIDI_BAJO = 36, MIDI_ACORDE = 48;   // Do2 y Do3: el bajo grave, el acorde por encima
export function izquierdaDe(c, modelo, desde = 0, hasta = Infinity) {
  const lista = c && Array.isArray(c.acordes) ? c.acordes : [];
  if (!lista.length) return [];
  const bj = bajos(modelo).botones, hay = (id) => bj.some((b) => b.id === id);
  const cp = (c.compas || [4, 4]), largo = Math.max(1, Math.round((cp[0] * 4) / (cp[1] || 4)));
  const out = [];
  for (const a of lista) {
    const r = ((Math.round(Number(a.r)) % 12) + 12) % 12, f = FILAS[a.f] ? a.f : "M", idB = "bajo:" + r, idA = f + ":" + r;
    if (!hay(idB) && !hay(idA)) continue;
    for (let k = Math.ceil(a.t - 1e-6); k < a.t + a.d - 1e-6; k++) {
      if (k < desde - 1e-6 || k >= hasta - 1e-6) continue;
      const pos = k % largo, esBajo = pos === 0 || (largo === 4 && pos === 2), id = esBajo ? idB : idA;
      if (!hay(id)) continue;
      out.push({ t: r4(k - desde), d: 0.9, id, tipo: esBajo ? "bajo" : "acorde", nombre: nombreBajo(id), midis: esBajo ? [MIDI_BAJO + r] : FILAS[f].int.map((x) => MIDI_ACORDE + r + x) });
    }
  }
  return out.sort((x, y) => x.t - y.t);
}
const r4 = (x) => Math.round(x * 10000) / 10000 + 0;

// ── La cascada (acordeon-6, 8-dic-2026, Mauro: «tiene que ser igual que la del bandoneón, con las barras que van bajando en la duración de las notas
// cayendo arriba de cada tecla… el teclado de la mano en el largo de la pantalla para tener más lugar para poner los dedos… practicar la digitación») ──
// Una canción (o una parte, o un ejercicio de la derecha) se prepara con la MISMA forma que usan los motores de la pestaña Canciones del bandoneón
// (`ritmoToque`, `ritmoAvanza`, `ejercicioDeCancion` + `tocar` de la guiada): notas { id, oks, midi, t, d, col, sub, dedo } con id = "R:<midi>".
const notaCascada = (midi, t, d, dedo) => ({ id: "R:" + midi, oks: ["R:" + midi], midi, t, d, col: ingles(pcDe(midi)), sub: nombreConOctava(midi), ...(dedo ? { dedo: String(dedo) } : {}) });
const r4a = r4;
/** La canción `c` en este acordeón, para la cascada: { titulo, tempo, notas, fin, corrimiento, faltan } (o null si no entra nada). Con `parte` (su
 *  nombre), sólo esa parte, con los tiempos desde cero (la octava se elige sobre la canción entera). */
export function prepAcordeon(c, modelo, parte = null) {
  const r = cancionEnAcordeon(c, modelo);
  let pasos = r.pasos, desde = 0, titulo = (c && c.titulo) || "";
  if (parte) {
    const p = partesDe(c).find((x) => x.nombre === parte);
    if (p) { pasos = pasos.filter((x) => x.t >= p.desde - 1e-6 && x.t < p.hasta - 1e-6); desde = p.desde; titulo += " · " + p.nombre; }
  }
  if (!pasos.length) return null;
  const notas = pasos.map((x) => notaCascada(x.midi, r4a(x.t - desde), x.d, x.dedo));
  return { id: String(c.id), titulo, tempo: c.tempo || 90, notas, fin: Math.max(...notas.map((n) => n.t + n.d)), corrimiento: r.corrimiento, faltan: r.faltan, desde,
    izq: izquierdaDe(c, modelo, desde, parte ? (partesDe(c).find((x) => x.nombre === parte) || { hasta: Infinity }).hasta : Infinity) };   // desde: dónde empieza en la canción (para la grabación)
}
/** Un ejercicio de la mano derecha como canción para la cascada: una negra por paso a 60 por minuto. Null si usa los bajos (se toca como antes). */
export function prepEjercicio(e) {
  if (!e || !e.pasos.length || e.pasos.some((p) => p.mano !== "R")) return null;
  const notas = e.pasos.map((p, i) => notaCascada(p.midi, i, 1, p.dedo));
  return { id: e.id, titulo: e.titulo, texto: e.texto || "", tempo: 60, notas, fin: notas.length, corrimiento: 0, faltan: 0 };
}

// ── El seguimiento (acordeon-2, 8-dic-2026, Mauro: «habrá objetivo de tiempo de práctica con la versión virtual del instrumento, un seguimiento del progreso
// en los ejercicios planteados y el progreso en el aprendizaje de alguna canción que ella eligió») ─────────────────────────────────────────────
// Se guarda en la cuenta, en progreso/{uid}.acordeon (lo escribe el alumno; lo leen él, su profesor y el administrador, como el resto del avance):
//   { meta: minutos por día, hechos: { id: { limpias, vueltas } }, cancion: { id, titulo, intentos, mejor, ultima, historial: [{ d, p }] }, en }
// Los minutos NO se guardan acá: salen de lo que ya mide la app por día (progreso/{uid}/dias, `min.acordeon`).
export const METAS = [10, 15, 20, 30];
export const META_INICIAL = 15;
const num = (x, def = 0) => (Number.isFinite(Number(x)) ? Number(x) : def);
/** Lo guardado, saneado (una cuenta nueva o un dato viejo no rompen nada). */
export function normalizar(a) {
  const o = a && typeof a === "object" ? a : {};
  const hechos = {};
  for (const [k, v] of Object.entries(o.hechos && typeof o.hechos === "object" ? o.hechos : {})) if (/^[a-z0-9-]{1,40}$/.test(k)) hechos[k] = { limpias: Math.max(0, Math.floor(num(v && v.limpias))), vueltas: Math.max(0, Math.floor(num(v && v.vueltas))) };
  const c = o.cancion && typeof o.cancion === "object" && o.cancion.id ? o.cancion : null;
  return { meta: METAS.includes(num(o.meta)) ? num(o.meta) : META_INICIAL, hechos,
    cancion: c ? { id: String(c.id).slice(0, 80), titulo: String(c.titulo || "").slice(0, 100), intentos: Math.max(0, Math.floor(num(c.intentos))), mejor: Math.min(100, Math.max(0, Math.round(num(c.mejor)))),
      ultima: Math.min(100, Math.max(0, Math.round(num(c.ultima)))), historial: (Array.isArray(c.historial) ? c.historial : []).filter((h) => h && /^\d{4}-\d{2}-\d{2}$/.test(h.d)).slice(-12).map((h) => ({ d: h.d, p: Math.min(100, Math.max(0, Math.round(num(h.p)))) })) } : null };
}
/** Junta lo de la cuenta con lo que había quedado en este teléfono (de antes de guardarse en la cuenta): de cada ejercicio, lo mejor de los dos. */
export function juntar(cuenta, local) {
  const a = normalizar(cuenta), b = normalizar(local), hechos = { ...a.hechos };
  for (const [k, v] of Object.entries(b.hechos)) { const x = hechos[k] || { limpias: 0, vueltas: 0 }; hechos[k] = { limpias: Math.max(x.limpias, v.limpias), vueltas: Math.max(x.vueltas, v.vueltas) }; }
  return { ...a, hechos, cancion: a.cancion || b.cancion };
}
/** Qué tan limpia salió una vuelta de una canción: los pasos sobre los toques (100 = sin errores). */
export const precision = (pasos, errores) => (pasos > 0 ? Math.round((pasos / (pasos + Math.max(0, errores))) * 100) : 0);
/** Elegir «mi canción» (si es otra, empieza de cero). */
export function elegirCancion(a, c) {
  const x = normalizar(a);
  if (x.cancion && x.cancion.id === c.id) return x;
  return { ...x, cancion: { id: String(c.id), titulo: String(c.titulo || ""), intentos: 0, mejor: 0, ultima: 0, historial: [] } };
}
/** Anotar una vuelta entera de «mi canción»: intentos, la última, la mejor y una marca por día (la mejor del día), hasta 12 días. */
export function anotarCancion(a, id, p, dia) {
  const x = normalizar(a);
  if (!x.cancion || x.cancion.id !== id) return x;
  const c = x.cancion, h = c.historial.slice(), u = h[h.length - 1];
  if (u && u.d === dia) u.p = Math.max(u.p, p); else h.push({ d: dia, p });
  return { ...x, cancion: { ...c, intentos: c.intentos + 1, ultima: p, mejor: Math.max(c.mejor, p), historial: h.slice(-12) } };
}
/** Los minutos de acordeón de los últimos `n` días (de los resúmenes por día de la app), con la meta: [{ dia, min, llego }]. */
export function minutosPorDia(docs, hoy, meta = META_INICIAL, n = 7) {
  const por = Object.fromEntries((docs || []).map((d) => [d.id, num(d.min && d.min.acordeon)]));
  const [y, m, dd] = hoy.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => { const t = new Date(y, m - 1, dd - (n - 1 - i)); const dia = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; const min = Math.round(por[dia] || 0); return { dia, min, llego: min >= meta }; });
}
/** El resumen para quien acompaña: nivel, ejercicios dominados, minutos y meta, y «mi canción». */
export function resumen(a, docs, hoy, modelo = MODELO_INICIAL) {
  const x = normalizar(a), ej = ejerciciosPara(modelo), dias = minutosPorDia(docs, hoy, x.meta, 7);
  return { meta: x.meta, nivel: nivelAbierto(ej, x.hechos), niveles: NIVELES.length, ejercicios: ej.length,
    dominados: ej.filter((e) => (x.hechos[e.id] || {}).limpias >= DOMINADO).length, empezados: ej.filter((e) => (x.hechos[e.id] || {}).vueltas > 0).length,
    hoy: dias[dias.length - 1].min, semana: dias.reduce((s, d) => s + d.min, 0), diasConMeta: dias.filter((d) => d.llego).length, dias, cancion: x.cancion, siguiente: (siguiente(ej, x.hechos) || {}).titulo || "" };
}
