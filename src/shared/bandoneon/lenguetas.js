// El afinador de lengüetas (afinacion-3, 22-dic-2026, comentarios de Mariano). Lógica pura (banco pruebas/lenguetas.mjs, con señales inventadas y con las grabaciones del bandoneón).
// Cada nota del bandoneón suena con DOS lengüetas a la vez, y NO están a la misma altura: una es la nota y la otra, la misma nota UNA OCTAVA ARRIBA (se ve en public/muestras-originales/: los armónicos impares
// dan una altura y los pares otra). afinacion-2 las buscaba casi a la misma altura: por eso decía tantas veces «suenan juntas» y podía cambiar una por otra.
//   · La GRAVE se mide sola en los armónicos IMPARES (1, 3, 5…): ahí la de arriba no tiene nada.
//   · La AGUDA cae en los PARES (2, 4, 6…), donde también está la grave: el pico que no es de la grave es de ella. Si en ningún par se aparta, están a la octava justa.
// Hace falta una ventana larga (65.536 muestras ≈ 1,4 s: 0,7 Hz por casilla).
import { hzDe, entreRef } from "../audio/referencia.js";

export const VENTANA = 65536;           // muestras que mira el afinador (sólo él: la escucha de las canciones usa 16384)
export const MAX_ARMONICO = 12, ANCHO_CENTS = 80, TOLERANCIA_INICIAL = 5;
export const LECTURAS_LISTA = 3;        // cuántas lecturas parecidas hacen falta para dar la medición por buena
const cents = (f, g) => 1200 * Math.log2(f / g);
const mediana = (v) => { const s = [...v].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
// la mediana que cuenta más lo que suena más fuerte: [{v, m}]
const medianaPesada = (l) => { const s = [...l].sort((a, b) => a.v - b.v), t = s.reduce((a, x) => a + x.m, 0); let a = 0; for (const x of s) { a += x.m; if (a >= t / 2) return x.v; } return null; };

/** Los picos (frecuencia interpolada y magnitud) del espectro `mag` entre `desde` y `hasta` Hz: máximos locales, a ≥ `minimo` de la magnitud más alta de la zona. Hasta dos, de grave a agudo. */
export function picosEn(mag, sr, N, desde, hasta, minimo = 0.2, piso = 0) {
  const bin = sr / N, a = Math.max(2, Math.floor(desde / bin)), b = Math.min(mag.length - 3, Math.ceil(hasta / bin));
  let max = 0; for (let i = a; i <= b; i++) if (mag[i] > max) max = mag[i];
  if (max <= 1e-9 || max < piso) return [];
  const out = [];
  for (let i = a; i <= b; i++) {
    if (!(mag[i] >= minimo * max && mag[i] >= piso && mag[i] > mag[i - 1] && mag[i] >= mag[i + 1])) continue;
    const y0 = Math.log(mag[i - 1] + 1e-12), y1 = Math.log(mag[i] + 1e-12), y2 = Math.log(mag[i + 1] + 1e-12), d = y0 - 2 * y1 + y2;
    out.push({ f: (i + (d < 0 ? 0.5 * (y0 - y2) / d : 0)) * bin, m: mag[i] });
  }
  return out.sort((p, q) => q.m - p.m).slice(0, 2).sort((p, q) => p.f - q.f);
}

/** El piso: un pico tiene que sobresalir 12 veces del ruido de fondo (la mediana del espectro). */
function pisoDeRuido(mag, bin) {
  const fondo = []; for (let i = Math.floor(200 / bin); i < Math.min(mag.length, Math.floor(5000 / bin)); i++) fondo.push(mag[i]);
  return 12 * (mediana(fondo) || 0) + 1e-9;
}
// El pico más fuerte cerca del armónico h de `f0`
function picoDe(mag, sr, N, f0, h, piso) {
  const f = f0 * h; if (f > sr * 0.45 || f > 6000) return null;
  const p = picosEn(mag, sr, N, f * Math.pow(2, -ANCHO_CENTS / 1200), f * Math.pow(2, ANCHO_CENTS / 1200), 0.2, piso);
  return p.length ? { h, picos: p, fuerte: p.reduce((a, b) => (b.m > a.m ? b : a)) } : null;
}

/** La nota de verdad: el oído del micrófono a veces se queda con un armónico fuerte (la octava, que es la lengüeta aguda, o la quinta de más arriba). Es la de abajo si están los armónicos que sólo ella tiene. */
export function notaDeAbajo(mag, sr, N, midi, ref = 440) {
  const piso = pisoDeRuido(mag, sr / N), la = entreRef(ref);
  for (const [baja, propios, hacenFalta] of [[19, [1, 2, 4, 5], 3], [12, [1, 3, 5], 2]]) {
    if (midi - baja < 36) continue;
    const f0 = hzDe(midi - baja, la), arm = [1, 2, 3, 4, 5, 6].map((h) => picoDe(mag, sr, N, f0, h, piso)), tope = Math.max(0, ...arm.map((x) => (x ? x.fuerte.m : 0)));
    if (propios.filter((h) => arm[h - 1] && arm[h - 1].fuerte.m >= 0.05 * tope).length >= hacenFalta) return midi - baja;
  }
  return midi;
}

/** Analiza el espectro de UNA nota (`midi` = la lengüeta grave) con el La4 `ref`. `una`: suena una sola lengüeta (la otra está tapada o afuera).
 *  → {midi, ref, objetivo, sola, justa, lenguetas: [grave, aguda] | [la sola]} o null si no hay nota. Cada lengüeta: {hz, cents}: `cents` contra SU altura exacta (la aguda, el doble de la grave).
 *  `justa`: no se apartan entre sí nada que se pueda medir (la aguda se informa como el doble de la grave). */
export function analizarLenguetas(mag, sr, N, midi, ref = 440, { una = false } = {}) {
  const la = entreRef(ref), objetivo = hzDe(midi, la), bin = sr / N, piso = pisoDeRuido(mag, bin), arm = {};
  for (let h = 1; h <= MAX_ARMONICO; h++) { const x = picoDe(mag, sr, N, objetivo, h, piso); if (x) arm[h] = x; }
  const altura = (lista) => { const max = Math.max(0, ...lista.map((x) => x.fuerte.m)), buenos = lista.filter((x) => x.fuerte.m >= 0.05 * max); return buenos.length ? mediana(buenos.map((x) => x.fuerte.f / x.h)) : null; };
  const todos = Object.values(arm), base = { midi, ref: la, objetivo };
  if (una && !todos.some((x) => x.h % 2) && todos.length) return analizarLenguetas(mag, sr, N, midi + 12, ref, { una });   // se eligió la nota y suena sola la de la octava
  if (una) { const f = altura(todos); return f ? { ...base, sola: true, justa: false, lenguetas: [{ hz: f, cents: cents(f, objetivo) }] } : null; }
  const grave = altura(todos.filter((x) => x.h % 2));
  if (!grave) return null;
  const pares = [];   // lo que dice cada armónico par de la lengüeta aguda: su altura y cuán fuerte
  for (const x of todos) {
    if (x.h % 2) continue;
    const suyo = grave * x.h, j = x.h / 2;
    if (x.picos.length === 2) { const [p, q] = x.picos, otro = Math.abs(p.f - suyo) > Math.abs(q.f - suyo) ? p : q; pares.push({ v: otro.f / j, m: otro.m, corrido: Math.abs(otro.f - suyo) / bin }); }
    else pares.push({ v: x.fuerte.f / j, m: x.fuerte.m, corrido: Math.abs(x.fuerte.f - suyo) / bin });
  }
  const aparte = pares.filter((x) => x.corrido >= 0.6), aguda = aparte.length ? medianaPesada(aparte) : 2 * grave;
  return { ...base, sola: false, justa: !aparte.length, lenguetas: [{ hz: grave, cents: cents(grave, objetivo) }, { hz: aguda, cents: cents(aguda, 2 * objetivo) }] };
}

/** Qué hacer con cada lengüeta. → [{cual: "grave"|"aguda"|"sola", hz, cents, accion: "bien"|"subir"|"bajar", pide (¢ que hay que mover), cuanto: "apenas"|"un poco"|"bastante"|"mucho", peor}] */
export function diagnostico(an, { tolerancia = TOLERANCIA_INICIAL } = {}) {
  if (!an) return [];
  const filas = an.lenguetas.map((l, i) => {
    const pide = Math.abs(l.cents);
    return { cual: an.sola ? "sola" : i ? "aguda" : "grave", hz: l.hz, cents: Math.round(l.cents * 10) / 10, accion: pide <= tolerancia ? "bien" : l.cents > 0 ? "bajar" : "subir", pide: Math.round(pide),
      cuanto: pide < 8 ? "apenas" : pide < 15 ? "un poco" : pide < 30 ? "bastante" : "mucho", peor: false };
  });
  const malas = filas.filter((f) => f.accion !== "bien");
  if (malas.length && filas.length > 1) malas.reduce((p, q) => (Math.abs(q.cents) > Math.abs(p.cents) ? q : p)).peor = true;
  return filas;
}

// ── La medición que queda fija (Mariano: «apenas dejo de tocar la nota me desaparece el mensaje») ──
/** Junta las lecturas de UNA nota sostenida: la mediana de las que sonaron parejo. `lista`: las últimas coinciden, ya se puede soltar. */
export function resumir(lecturas) {
  if (!lecturas.length) return null;
  const max = Math.max(...lecturas.map((x) => x.nivel)), buenas = lecturas.filter((x) => x.nivel >= 0.6 * max).map((x) => x.an), u = buenas[buenas.length - 1], fin = buenas.slice(-LECTURAS_LISTA);
  const lenguetas = u.lenguetas.map((_, k) => ({ hz: mediana(buenas.map((x) => x.lenguetas[k].hz)), cents: mediana(buenas.map((x) => x.lenguetas[k].cents)) }));
  const parejas = u.lenguetas.every((_, k) => { const v = fin.map((x) => x.lenguetas[k].cents); return Math.max(...v) - Math.min(...v) <= 3; });
  return { ...u, lenguetas, justa: buenas.filter((x) => x.justa).length > buenas.length / 2, lista: fin.length >= LECTURAS_LISTA && parejas };
}
export const SIN_MEDIR = { midi: null, lecturas: [], muestra: null, sonando: false, fallas: 0 };
/** Entra una lectura ({nivel, an}; an null = no se reconoce una nota). Lo mostrado NO se borra al callarse: lo reemplaza la nota siguiente, recién cuando se oyó dos veces seguidas. */
export function seguir(est, { nivel, an }) {
  if (!an) return est.fallas + 1 >= 2 ? soltar(est) : { ...est, fallas: est.fallas + 1 };
  const misma = est.midi === an.midi && est.lecturas.length && est.lecturas[0].an.sola === an.sola && est.lecturas[0].an.ref === an.ref;
  const lecturas = [...(misma ? est.lecturas : []), { nivel, an }].slice(-12);
  return { midi: an.midi, lecturas, sonando: true, fallas: 0, muestra: lecturas.length >= 2 || !est.muestra ? resumir(lecturas) : est.muestra };
}
/** Se dejó de tocar: queda lo último medido. */
export const soltar = (est) => ({ ...est, lecturas: [], sonando: false, fallas: 0 });

/** El La en el que está el bandoneón entero, si no es el elegido: con cinco notas o más, lo que se apartan en promedio (la mediana). `medidas`: {midi: [¢ de cada lengüeta]} contra `ref`. → Hz o null. */
export function laDelInstrumento(medidas, ref) {
  const notas = Object.values(medidas); if (notas.length < 5) return null;
  const m = mediana(notas.flat()); if (Math.abs(m) < 4) return null;
  const hz = Math.round(ref * Math.pow(2, m / 1200) * 2) / 2; return entreRef(hz) === hz && hz !== ref ? hz : null;
}

// ── La hoja: lo anotado, lengüeta por lengüeta (Mariano: «voy a anotar lo que me dice, lengüeta por lengüeta») ──
export const TOPE_HOJA = 300;
/** Lo guardado en el aparato, limpio: lo que no se entiende se saltea. */
export function leerHoja(crudo) {
  let l; try { l = JSON.parse(crudo || "[]"); } catch (e) { return []; }
  return (Array.isArray(l) ? l : []).filter((x) => x && Number.isInteger(x.midi) && Array.isArray(x.filas) && x.filas.length && x.filas.every((f) => f && Number.isFinite(f.cents) && ["grave", "aguda", "sola"].includes(f.cual) && ["bien", "subir", "bajar"].includes(f.accion))).slice(0, TOPE_HOJA);
}
/** Anota una medición, la más nueva arriba. */
export const anotar = (hoja, { id, an, filas, mano, fuelle }) => [{ id, midi: an.midi, ref: an.ref, mano, fuelle, nota: "", filas: filas.map(({ cual, cents: c, accion }) => ({ cual, cents: Math.round(c), accion })) }, ...hoja].slice(0, TOPE_HOJA);
