// public/cuenta/calibraciones.js (calibracion-nube-1, 14-dic-2026, Mauro: «que las calibraciones del teclado que se guarden cada usuario se quede registrado en la base de datos,
// la información que detecta el micrófono, para que eso nos sirva de dato estadístico al avanzar en el desarrollo»). Cuenta pura, sin pantalla ni SDK (banco pruebas/calibraciones.mjs).
// Qué se guarda: SÓLO números de la afinación (por tecla: la nota que se oyó y los cents que se aparta), el modo elegido, de dónde salió y una clase de aparato muy gruesa.
// NUNCA audio, ni el user agent entero, ni el nombre de nadie. calibraciones/{uid} = lo vigente; calibraciones/{uid}/eventos/{id} = cada vez que se guardó (la historia, para estadística).
export const ORIGENES = ["calibrar", "probar", "registrar", "modo", "borrar"];
export const MAX_TECLAS = 200;

/** Una clase gruesa de aparato, para estadística: no se guarda el user agent. */
export function aparatoDe(ua) {
  const s = String(ua || "");
  if (/iPad/i.test(s) || (/Macintosh/i.test(s) && /Mobile/i.test(s))) return "ipad";
  if (/iPhone|iPod/i.test(s)) return "iphone";
  if (/Android/i.test(s)) return /Mobile/i.test(s) ? "android-telefono" : "android-tablet";
  if (/Windows|Macintosh|Linux|CrOS/i.test(s)) return "computadora";
  return "otro";
}

/** Lo que se manda a la base: sólo claves con forma de tecla y números creíbles. Devuelve null si no hay nada que guardar. */
export function cuerpoCalibracion(afin, origen, aparato, ahora) {
  const reg = {};
  for (const [k, v] of Object.entries((afin && afin.reg) || {}).slice(0, MAX_TECLAS)) {
    if (!/^[LR]\d+\|(abre|cierra)$/.test(k) || !v || !Number.isInteger(v.midi) || v.midi < 24 || v.midi > 108) continue;
    reg[k] = { midi: v.midi, cents: Number.isFinite(v.cents) ? Math.round(Math.max(-100, Math.min(100, v.cents)) * 10) / 10 : 0 };
  }
  const modo = afin && afin.modo === "ajustar" ? "ajustar" : "ignorar";
  const org = ORIGENES.includes(origen) ? origen : "calibrar";
  const n = Object.keys(reg).length, cents = Object.values(reg).map((v) => Math.abs(v.cents));
  return { reg, modo, origen: org, aparato: aparato || "otro", en: ahora, n, flojas: cents.filter((c) => c > 25).length };
}

/** ¿Cambió algo que valga la pena anotar? (mismo registro y mismo modo = nada). */
export const cambio = (a, b) => JSON.stringify([a.reg, a.modo]) !== JSON.stringify([b.reg, b.modo]);

/** La resumen para estadística de un montón de calibraciones: cuántas personas, teclas, y el desvío medio por tecla. */
export function estadistica(docs) {
  const por = {}; let personas = 0, teclas = 0;
  for (const d of docs || []) {
    if (!d || !d.reg) continue; personas++;
    for (const [k, v] of Object.entries(d.reg)) { teclas++; (por[k] = por[k] || []).push(v.cents); }
  }
  const teclasDe = Object.entries(por).map(([k, c]) => ({ k, n: c.length, medio: Math.round((c.reduce((s, x) => s + x, 0) / c.length) * 10) / 10 })).sort((a, b) => b.n - a.n);
  return { personas, teclas, teclasDe };
}
