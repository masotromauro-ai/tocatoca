// pruebas/latencia.mjs — latencia-1 (14-dic-2026): la medición del retraso del micrófono, con node a secas (sin micrófono ni parlante).
// Lo que cuida: que el procesador anote la PRIMERA muestra que suena (ni antes con el ruido de fondo, ni tarde), que reconozca la nota con el MISMO cuadro
// corto que la escucha de Canciones (y en el mismo orden de tiempo que mide pruebas/escucha.mjs), que su código salga de las funciones de mic.js, y las cuentas.
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import { mediana, resumen, textoResumen, fuenteMedicion, MEDIR, CANDS_MEDIR } from "../src/shared/audio/latencia.js";
import { micEstimar, espectroComoAnalizador } from "../src/shared/audio/mic.js";
let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; } catch (e) { mal++; console.log("✖", n, e.message); } };

t("la mediana: impar, par, y sin números", () => {
  assert.equal(mediana([5, 1, 3]), 3); assert.equal(mediana([4, 1, 3, 2]), 2.5); assert.equal(mediana([NaN, null]), null);
});
t("el resumen separa la entrada cuando el navegador dice la salida", () => {
  const s = resumen({ ida: [120, 118, 125, 300, 119], reconocer: [60, 70, 65], salidaMs: 40 });
  assert.equal(s.idaMs, 120); assert.equal(s.entradaMs, 80); assert.equal(s.reconocerMs, 65); assert.equal(s.totalMs, 145); assert.equal(s.totalEsTope, false);
});
t("sin la salida, el total es un tope (ida y vuelta + reconocer)", () => {
  const s = resumen({ ida: [100, 100, 100], reconocer: [60, 60, 60], salidaMs: 0 });
  assert.equal(s.entradaMs, null); assert.equal(s.totalMs, 160); assert.equal(s.totalEsTope, true);
});
t("con menos de 3 medidas, esa parte no alcanza", () => {
  const s = resumen({ ida: [100, 100], reconocer: [60, 60, 60] });
  assert.equal(s.idaMs, null); assert.equal(s.totalMs, null); assert.equal(s.oyo.pitidos, 2);
});
t("el texto para copiar dice cada número y nada de la persona", () => {
  const x = textoResumen(resumen({ ida: [120, 120, 120], reconocer: [60, 60, 60], salidaMs: 40, informadaMs: 12 }), "Android");
  for (const p of ["Ida y vuelta", "120 ms", "Entrada estimada: 80 ms", "el micrófono dice 12 ms", "Reconocer la nota", "Total con el bandoneón: 140 ms"]) assert.ok(x.includes(p), p);
});
t("el código del worklet sale de las mismas funciones de mic.js", () => {
  const f = fuenteMedicion();
  assert.ok(f.includes(String(micEstimar)) && f.includes(String(espectroComoAnalizador)));
});

// El procesador, de a 128 muestras como el navegador, con `currentFrame` corriendo
function correr(y, sr, armar) {
  const env = []; let proc = null;
  const ctx = { sampleRate: sr, currentFrame: 0, Math, Float32Array, Map, Set, Array, Number,
    AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => env.push(m), onmessage: null }; } },
    registerProcessor: (nombre, C) => { assert.equal(nombre, "medicion-bandomaps"); proc = new C(); } };
  vm.runInNewContext(fuenteMedicion(), ctx);
  proc.port.onmessage({ data: { armar } });
  for (let n = 0; n + 128 <= y.length; n += 128) { ctx.currentFrame = n; proc.process([[y.subarray(n, n + 128)]]); }
  return env;
}
const SR = 44100;
let semilla = 7; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 - 0.5; };
t("un pitido después de ruido de fondo: anota su primera muestra (±1 ms), no antes", () => {
  const ini = 20011, y = Float32Array.from({ length: SR }, (_, i) => azar() * 0.004 + (i >= ini && i < ini + 1300 ? 0.5 * Math.sin(2 * Math.PI * 1500 * (i - ini) / SR + 0.3) : 0));
  const env = correr(y, SR, {});
  assert.equal(env.length, 1, JSON.stringify(env));
  assert.ok(env[0].onset >= ini && env[0].onset - ini <= SR / 1000, `onset ${env[0].onset} vs ${ini}`);
});
t("en silencio no anota nada", () => {
  const y = Float32Array.from({ length: SR / 2 }, () => azar() * 0.004);
  assert.equal(correr(y, SR, {}).length, 0);
});

const DIR = new URL("../public/", import.meta.url);
function leerWav(ruta) {
  const b = fs.readFileSync(new URL(ruta, DIR)); let p = 12, sr = 44100, d = null, bits = 16, can = 1;
  while (p < b.length) { const id = b.toString("ascii", p, p + 4), n = b.readUInt32LE(p + 4); if (id === "fmt ") { can = b.readUInt16LE(p + 10); sr = b.readUInt32LE(p + 12); bits = b.readUInt16LE(p + 22); } if (id === "data") d = b.subarray(p + 8, p + 8 + n); p += 8 + n + (n & 1); }
  assert.equal(bits, 16); const x = new Float32Array(d.length / 2 / can); for (let i = 0; i < x.length; i++) x[i] = d.readInt16LE(2 * i * can) / 32768; return { sr, x };
}
t("la muestra real del bandoneón (la que suena al medir): la reconoce como en la escucha de Canciones (< 110 ms desde que se oye)", () => {
  const { sr, x } = leerWav(MEDIR.muestra), ini = Math.round(sr * 0.4), y = new Float32Array(ini + Math.round(sr * 0.8));
  for (let i = 0; i < y.length; i++) y[i] = azar() * 0.003 + (i >= ini && i - ini < x.length ? x[i - ini] : 0);
  const env = correr(y, sr, { objetivo: MEDIR.objetivo, cands: CANDS_MEDIR, maxN: 2 });
  const o = env.find((m) => Number.isFinite(m.onset) && !("reconoce" in m)), r = env.find((m) => Number.isFinite(m.reconoce));
  assert.ok(o && o.onset >= ini && o.onset - ini < sr * 0.03, "onset " + (o && (o.onset - ini)));
  assert.ok(r, "no la reconoció");
  const ms = (r.reconoce - r.onset) / sr * 1000;
  console.log(`  la muestra de La 4: se oye en +${Math.round((o.onset - ini) / sr * 1000)} ms y se reconoce ${Math.round(ms)} ms después`);
  assert.ok(ms > 10 && ms < 110, String(ms));
});
t("con otra nota sonando (un semitono arriba) no la da por reconocida", () => {
  const { sr, x } = leerWav("muestras/bando-der-abre-70.wav"), ini = Math.round(sr * 0.4), y = new Float32Array(ini + Math.round(sr * 0.8));
  for (let i = 0; i < y.length; i++) y[i] = azar() * 0.003 + (i >= ini && i - ini < x.length ? x[i - ini] : 0);
  const env = correr(y, sr, { objetivo: MEDIR.objetivo, cands: CANDS_MEDIR, maxN: 2 });
  assert.ok(!env.some((m) => Number.isFinite(m.reconoce)));
});

console.log(`${mal ? "✖" : "✔"} latencia: ${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
