// capas-1 (29-dic-2026, Mariano: «yo me puedo ir haciendo rítmicas, sumando… podemos armar un acompañamiento para tocar arriba una melodía»; Mauro: «pensando en un instrumento midi casi»):
// la cuenta de las CAPAS de Ejecución, sin sonido ni pantalla (banco pruebas/capas.mjs). No se guarda audio: se guarda qué botón se tocó, con qué fuelle, cuándo, cuánto duró y la presión.
// Todo se mide en TIEMPOS (la negra vale 1) desde el comienzo de la ronda: por eso la velocidad se cambia después sin tocar lo grabado.
export const MAX_CAPAS = 6, COMPASES = [2, 4, 8], PULSOS = [2, 3, 4], BPM_MIN = 40, BPM_MAX = 200, CORR_MAX = 200;
export const INICIAL = { bpm: 90, pulsos: 2, compases: 4, metro: true, capas: [] };
// Quien se adelanta al 1 quiso tocar el 1; y lo que llega pegado al final es el 1 de la vuelta siguiente, que ya no se graba.
const ANTES_S = 0.15, FINAL_S = 0.08, MAX_NOTAS = 600, MAX_AIRE = 1500;
const r4 = (v) => Math.round(v * 1e4) / 1e4, limita = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, a, b, si) => (Number.isFinite(v) ? limita(v, a, b) : si);

export const largo = (c) => c.pulsos * c.compases;
export const segundos = (c) => 60 / c.bpm;   // lo que dura un tiempo

/** Cuándo vuelve a sonar cada cosa de una ronda de `L` tiempos, dentro de [a, b) y nunca antes de `desde`. `corr`: corrimiento en tiempos (la capa entera, antes o después). */
export function ocurrencias(lista, L, a, b, desde = 0, corr = 0) {
  const r = [], ini = Math.max(a, desde);
  for (const n of lista) {
    const t = (((n.t + corr) % L) + L) % L;
    for (let en = t + Math.ceil((ini - t) / L - 1e-9) * L; en < b - 1e-9; en += L) r.push({ n, en });
  }
  return r.sort((x, y) => x.en - y.en);
}

/** Una toma: la vuelta que se está grabando, que empieza en el tiempo `desde`. */
export const nuevaToma = (id, desde, presion) => ({ id, desde, notas: [], aire: [{ t: 0, v: presion }], abiertas: {} });
export function anotar(toma, c, boton, f, en) {
  const L = largo(c), s = segundos(c), t = en - toma.desde;
  if (t < -ANTES_S / s || t > L - FINAL_S / s || toma.abiertas[boton] || toma.notas.length >= MAX_NOTAS) return null;
  const n = { b: boton, f, t: r4(Math.max(0, t)), d: null };
  toma.notas.push(n); toma.abiertas[boton] = n;
  return n;
}
export function soltar(toma, c, boton, en) {
  const n = toma.abiertas[boton]; if (!n) return;
  n.d = r4(limita(en - toma.desde - n.t, 0.04, largo(c) - n.t)); delete toma.abiertas[boton];
}
export function anotarAire(toma, c, v, en) {
  const t = r4(en - toma.desde), u = toma.aire[toma.aire.length - 1];
  if (t <= 0) { toma.aire = [{ t: 0, v }]; return; }
  if (t >= largo(c) || Math.abs(u.v - v) < 0.015 || toma.aire.length >= MAX_AIRE) return;
  toma.aire.push({ t, v: r4(v) });
}
/** Termina la vuelta: lo que seguía apretado llega hasta el final. Sin notas no hay capa (se sigue esperando). */
export function cerrar(toma, c) {
  if (!toma.notas.length) return null;
  const L = largo(c);
  return { id: toma.id, notas: toma.notas.map((n) => ({ ...n, d: n.d ?? r4(L - n.t) })), aire: toma.aire, vol: 0.8, muda: false, corr: 0 };
}
/** De qué mano es una capa: «izq», «der» o «ambas». */
export function manoDe(capa) { const i = capa.notas.some((n) => n.b[0] === "L"), d = capa.notas.some((n) => n.b[0] === "R"); return i && d ? "ambas" : i ? "izq" : "der"; }

/** Lo guardado en el aparato, revisado: lo que no se entiende se deja afuera, nunca rompe la pantalla. */
export function limpiar(g) {
  const o = g && typeof g === "object" ? g : {};
  const c = { bpm: Math.round(num(o.bpm, BPM_MIN, BPM_MAX, INICIAL.bpm)), pulsos: PULSOS.includes(o.pulsos) ? o.pulsos : INICIAL.pulsos, compases: COMPASES.includes(o.compases) ? o.compases : INICIAL.compases, metro: o.metro !== false };
  const L = largo(c);
  const capas = (Array.isArray(o.capas) ? o.capas : []).slice(0, MAX_CAPAS).map((k, i) => {
    const notas = (Array.isArray(k && k.notas) ? k.notas : []).filter((n) => n && /^[LR]\d\d$/.test(n.b) && ["abre", "cierra"].includes(n.f) && n.t >= 0 && n.t < L && n.d > 0).slice(0, MAX_NOTAS).map((n) => ({ b: n.b, f: n.f, t: n.t, d: Math.min(n.d, L - n.t) }));
    const aire = (Array.isArray(k && k.aire) ? k.aire : []).filter((p) => p && p.t >= 0 && p.t < L && p.v >= 0 && p.v <= 1).slice(0, MAX_AIRE).map((p) => ({ t: p.t, v: p.v }));
    return { id: Number.isFinite(k && k.id) ? k.id : i + 1, notas, aire: aire.length ? aire : [{ t: 0, v: 0.8 }], vol: num(k && k.vol, 0, 1, 0.8), muda: !!(k && k.muda), corr: num(k && k.corr, -CORR_MAX, CORR_MAX, 0) };
  }).filter((k) => k.notas.length);
  return { ...c, capas };
}
