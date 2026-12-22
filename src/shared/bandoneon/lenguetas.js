// afinacion-2 (22-dic-2026, Mauro: «un asistente… capaz de escuchar las dos lengüetas que están sonando en la nota y decir cuál de las dos está desafinada y si hay que subir o bajar cada una»).
// Lógica pura (banco pruebas/lenguetas.mjs). Cada nota del bandoneón suena con DOS lengüetas a la vez, casi en la misma altura. Para oírlas por separado hace falta mirar el espectro con MUCHA
// resolución (una ventana larga, 65.536 muestras ≈ 1,4 s: 0,7 Hz por casilla) y mirar sus ARMÓNICOS: si las dos lengüetas se llevan Δ Hz, el armónico h se separa h·Δ Hz, así que la diferencia que no se ve en
// la fundamental sí se ve en el 4.º o 6.º. De cada armónico con dos picos salen las dos alturas (f/h); de los que tienen uno solo, la altura de las dos juntas.
// Límites (a decir en pantalla): sin sostener la nota ~1,5 s, o con las dos lengüetas a menos de ~0,3 Hz entre sí, no se separan (se dice «suenan juntas», sin inventar cuál es cuál).
import { hzDe, entreRef } from "../audio/referencia.js";

export const VENTANA = 65536;           // muestras que mira el afinador (sólo él: la escucha de las canciones usa 16384)
export const MAX_ARMONICO = 8, ANCHO_CENTS = 80, TOLERANCIA_INICIAL = 5;
const cents = (f, g) => 1200 * Math.log2(f / g);
const mediana = (v) => { const s = [...v].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };

/** Los picos (frecuencia interpolada y magnitud) del espectro `mag` entre `desde` y `hasta` Hz: máximos locales, a ≥ `minimo` de la magnitud más alta de la zona. */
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

/** Analiza el espectro de UNA nota (`midi`) con el La4 `ref`. → {midi, ref, objetivo, resueltas, lenguetas:[{hz, cents}] (de la grave a la aguda), batido, armonicos} o null si no hay nota.
 *  `resueltas` = se pudieron separar las dos lengüetas; si no, `lenguetas` trae UNA sola (las dos juntas). `cents` es contra la altura exacta de la nota con ese La. */
export function analizarLenguetas(mag, sr, N, midi, ref = 440) {
  const la = entreRef(ref), objetivo = hzDe(midi, la), bin = sr / N, pares = [], solos = [], info = {};
  // el ruido de fondo: la mediana del espectro (el ruido es parejo; una lengüeta es un pico). Un pico tiene que sobresalir 12 veces: así los «armónicos» que no existen no inventan una segunda lengüeta.
  const fondo = []; for (let i = Math.floor(200 / bin); i < Math.min(mag.length, Math.floor(5000 / bin)); i++) fondo.push(mag[i]);
  const piso = 12 * (mediana(fondo) || 0) + 1e-9;
  for (let h = 1; h <= MAX_ARMONICO; h++) {
    const f = objetivo * h; if (f > sr * 0.45 || f > 6000) break;
    const p = picosEn(mag, sr, N, f * Math.pow(2, -ANCHO_CENTS / 1200), f * Math.pow(2, ANCHO_CENTS / 1200), 0.25, piso);
    info[h] = p.length;
    if (p.length === 2 && p[1].f - p[0].f > 1.6 * bin) pares.push({ h, a: p[0].f / h, b: p[1].f / h });
    else if (p.length) solos.push(p[0].f / h);
  }
  if (!pares.length && !solos.length) return null;
  // un par vale si los armónicos de abajo cuentan la misma historia: donde tendrían que verse dos picos (k·d > 3 casillas) hay dos
  const vale = (x) => {
    const d = x.b - x.a; if (!(d > 0) || Math.abs(cents(x.b, x.a)) >= ANCHO_CENTS) return false;
    for (let k = 1; k < x.h; k++) {
      if (!info[k]) continue;
      if (k * d > 3 * bin && info[k] === 1) return false;
    }
    return true;
  };
  // las lengüetas se empujan entre sí cuando los picos están casi pegados (la altura sale corrida unos centésimos): si hay armónicos donde los picos quedan a 4 casillas o más, se usan sólo esos
  const validos = pares.filter(vale), lejos = validos.filter((x) => x.h * (x.b - x.a) >= 4 * bin), buenos = lejos.length ? lejos : validos;
  if (buenos.length) {
    const dif = mediana(buenos.map((x) => x.b - x.a)), parecidos = buenos.filter((x) => Math.abs(x.b - x.a - dif) <= Math.max(0.15, dif * 0.4));
    const usadas = parecidos.length ? parecidos : buenos, fa = mediana(usadas.map((x) => x.a)), fb = mediana(usadas.map((x) => x.b));
    return { midi, ref: la, objetivo, resueltas: true, lenguetas: [{ hz: fa, cents: cents(fa, objetivo) }, { hz: fb, cents: cents(fb, objetivo) }], batido: fb - fa, armonicos: usadas.map((x) => x.h) };
  }
  const f = mediana([...solos, ...pares.map((x) => Math.sqrt(x.a * x.b))]);
  return { midi, ref: la, objetivo, resueltas: false, lenguetas: [{ hz: f, cents: cents(f, objetivo) }], batido: 0, armonicos: [] };
}

/** Qué hacer con cada lengüeta. `meta`: {modo: "par" (las dos a la altura exacta) | "batido" (la grave exacta y la aguda `batidoHz` Hz arriba: el temblor de la afinación arrastrada), batidoHz, tolerancia (¢)}.
 *  → [{hz, cents (error contra lo que tiene que ser), accion: "bien"|"subir"|"bajar", pide (¢ que hay que mover), cual: "grave"|"aguda"|"juntas", peor}] */
export function diagnostico(an, meta = {}) {
  if (!an) return [];
  const tol = Number.isFinite(meta.tolerancia) ? meta.tolerancia : TOLERANCIA_INICIAL, batido = meta.modo === "batido" && Number.isFinite(meta.batidoHz) ? meta.batidoHz : 0;
  const metas = an.resueltas ? [an.objetivo, an.objetivo + batido] : [an.objetivo];
  const filas = an.lenguetas.map((l, i) => {
    const error = cents(l.hz, metas[i]), accion = Math.abs(error) <= tol ? "bien" : error > 0 ? "bajar" : "subir";
    return { hz: l.hz, cents: Math.round(error * 10) / 10, accion, pide: Math.round(Math.abs(error) * 10) / 10, cual: an.resueltas ? (i ? "aguda" : "grave") : "juntas", peor: false };
  });
  const malas = filas.filter((f) => f.accion !== "bien");
  if (malas.length) { const m = malas.reduce((p, q) => (Math.abs(q.cents) > Math.abs(p.cents) ? q : p)); m.peor = filas.length > 1 && malas.length > 0; }
  return filas;
}
