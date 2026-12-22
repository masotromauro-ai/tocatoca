// pruebas/escucha.mjs — la escucha por micrófono en su hilo (fase 7 de ARQUITECTURA.md, 17-nov-2026), con node a
// secas. Lo que cuida: que el espectro sea el MISMO que daba el AnalyserNode (si no, micEstimar detectaría otra
// cosa), que el worklet detecte un acorde de verdad, y que su código salga de las mismas funciones (una copia).
import assert from "node:assert/strict";
import vm from "node:vm";
import { fftEnLugar, espectroComoAnalizador, micEstimar, micEsperada, micPico, micCents, micNivel, fuenteWorklet } from "../src/shared/audio/mic.js";
import { pisoDe, promDe, umbralParaRuido, UMBRAL_INICIAL } from "../src/shared/audio/escucha.js";
let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; } catch (e) { mal++; console.log("✖", n, e.message); } };
const cerca = (a, b, tol) => Math.abs(a - b) <= tol;

t("la FFT da lo mismo que la cuenta directa (DFT)", () => {
  const N = 64, x = Float32Array.from({ length: N }, (_, i) => Math.sin(i * 1.3) + 0.5 * Math.cos(i * 0.37) + (i % 7) / 10);
  const re = Float32Array.from(x), im = new Float32Array(N); fftEnLugar(re, im);
  for (let k = 0; k < N; k++) {
    let r = 0, m = 0; for (let n = 0; n < N; n++) { r += x[n] * Math.cos(2 * Math.PI * k * n / N); m -= x[n] * Math.sin(2 * Math.PI * k * n / N); }
    assert.ok(cerca(re[k], r, 1e-3) && cerca(im[k], m, 1e-3), `k=${k}`);
  }
});
t("el espectro tiene la escala del AnalyserNode: un seno de amplitud 1 da 0,21 (Blackman: a0/2)", () => {
  const N = 4096, k0 = 200, x = Float32Array.from({ length: N }, (_, n) => Math.sin(2 * Math.PI * k0 * n / N));
  const mag = espectroComoAnalizador(x, null, 0.3);
  assert.ok(cerca(mag[k0], 0.21, 0.002), String(mag[k0]));
  assert.ok(mag[k0 + 10] < 1e-3);
});
t("el suavizado entre cuadros es el de la especificación: τ·anterior + (1−τ)·actual", () => {
  const N = 1024, x = Float32Array.from({ length: N }, (_, n) => Math.sin(2 * Math.PI * 50 * n / N));
  const uno = espectroComoAnalizador(x, null, 0.3), dos = espectroComoAnalizador(new Float32Array(N), uno, 0.3);
  assert.ok(cerca(dos[50], 0.3 * uno[50], 1e-6));
});

// Un acorde de lengüetas: cada nota con armónicos que bajan, como el bandoneón
const SR = 44100, N = 16384;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const acorde = (notas, largo, desde = 0) => Float32Array.from({ length: largo }, (_, i) => {
  const tt = (i + desde) / SR; let v = 0;
  for (const m of notas) for (let h = 1; h <= 5; h++) v += (0.12 / h) * Math.sin(2 * Math.PI * hz(m) * h * tt);
  return v; });
const CANDS = new Set(Array.from({ length: 40 }, (_, i) => 45 + i));

t("con el espectro nuevo, micEstimar encuentra el acorde (Do–Mi–Sol)", () => {
  const mag = espectroComoAnalizador(acorde([60, 64, 67], N), null, 0.3);
  assert.deepEqual(micEstimar(mag, SR, N, CANDS, 5), [60, 64, 67]);
});
t("y una nota sola, en modo nota", () => {
  const mag = espectroComoAnalizador(acorde([57], N), null, 0.3);
  assert.deepEqual(micEstimar(mag, SR, N, CANDS, 1), [57]);
});

t("el worklet: corre entero, de a 128 muestras como el navegador, y detecta el acorde", () => {
  const enviados = []; let proc = null;
  const ctx = {
    sampleRate: SR, Math, Float32Array, Map, Set, Array,
    AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => enviados.push(m), onmessage: null }; } },
    registerProcessor: (nombre, C) => { assert.equal(nombre, "escucha-bandomaps"); proc = new C(); },
  };
  vm.runInNewContext(fuenteWorklet(), ctx);
  proc.port.onmessage({ data: { cands: [...CANDS], maxN: 5 } });
  const total = N + 4 * Math.round(SR * 0.07);
  for (let i = 0; i < total; i += 128) proc.process([[acorde([62, 66, 69], 128, i)]]);
  assert.ok(enviados.length >= 3, `mandó ${enviados.length}`);
  assert.deepEqual([...enviados[enviados.length - 1]], [62, 66, 69]);
});
t("el worklet no manda nada hasta juntar un cuadro entero, y sin entrada no se cae", () => {
  const enviados = []; let proc = null;
  vm.runInNewContext(fuenteWorklet(), { sampleRate: SR, Math, Float32Array, Map, Set, Array,
    AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => enviados.push(m) }; } },
    registerProcessor: (_n, C) => { proc = new C(); } });
  for (let i = 0; i < N - 256; i += 128) proc.process([[new Float32Array(128)]]);
  assert.equal(enviados.length, 0);
  assert.equal(proc.process([[]]), true);
  assert.equal(proc.process([]), true);
});
t("el código del worklet sale de las mismas funciones de mic.js (una sola copia de la lógica)", () => {
  const f = fuenteWorklet();
  for (const fn of [fftEnLugar, espectroComoAnalizador, micEstimar, micCents]) assert.ok(f.includes(String(fn)), fn.name);
  assert.match(f, /registerProcessor\("escucha-bandomaps"/);
});

// Una nota desafinada: lo que suena es la nota m con `cents` centésimas de más o de menos (un bandoneón con una lengüeta floja, o a 442 Hz)
const desafinada = (m, cents, largo, desde = 0) => Float32Array.from({ length: largo }, (_, i) => {
  const tt = (i + desde) / SR; let v = 0, f = hz(m) * Math.pow(2, cents / 1200);
  for (let h = 1; h <= 5; h++) v += (0.12 / h) * Math.sin(2 * Math.PI * f * h * tt);
  return v; });
for (const [m, c] of [[57, 0], [57, 22], [64, -30], [72, 15], [69, -42], [60, 38]]) {
  t(`micCents mide ${c} centésimas en la nota ${m} (±4)`, () => {
    const mag = espectroComoAnalizador(desafinada(m, c, N), null, 0.3), got = micCents(mag, SR, N, m);
    assert.ok(got !== null && cerca(got, c, 4), `dio ${got}`);
  });
}
t("micCents no inventa: sin señal da null", () => { assert.equal(micCents(espectroComoAnalizador(new Float32Array(N), null, 0.3), SR, N, 60), null); });
t("el worklet con {cents:true} manda las notas y su desafinación", () => {
  const enviados = []; let proc = null;
  vm.runInNewContext(fuenteWorklet(), { sampleRate: SR, Math, Float32Array, Map, Set, Array,
    AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => enviados.push(m), onmessage: null }; } },
    registerProcessor: (_n, C) => { proc = new C(); } });
  proc.port.onmessage({ data: { cands: [...CANDS], maxN: 1, cents: true } });
  for (let i = 0; i < N + 4 * Math.round(SR * 0.07); i += 128) proc.process([[desafinada(62, 25, 128, i)]]);
  const u = enviados[enviados.length - 1];
  assert.deepEqual([...u.notas], [62]); assert.ok(cerca(u.cents[62], 25, 5), String(u.cents[62]));
});


// ── escucha-2 (10-dic-2026): la escucha RÁPIDA, medida con las muestras REALES del bandoneón (public/muestras-originales, mano derecha abriendo).
// Se toca una nota y enseguida otra (legato, como en una melodía) y se mide cuánto tarda el worklet en confirmar la nueva: con el cuadro largo (
// 3 de 5 cuadros, lo de siempre) y con el rápido (2 cuadros seguidos). Y se cuida lo que más importa: que el rápido NO acepte la nota esperada
// cuando suena otra (un semitono, un tono o una octava al lado).
import fs from "node:fs";
const DIR_M = new URL("../public/muestras-originales/", import.meta.url);
function leerWav(nombre) {
  const b = fs.readFileSync(new URL(nombre, DIR_M)); let p = 12, sr = 44100, d = null;
  while (p < b.length) { const id = b.toString("ascii", p, p + 4), n = b.readUInt32LE(p + 4); if (id === "fmt ") sr = b.readUInt32LE(p + 12); if (id === "data") d = b.subarray(p + 8, p + 8 + n); p += 8 + n + (n & 1); }
  const x = new Float32Array(d.length / 2); for (let i = 0; i < x.length; i++) x[i] = d.readInt16LE(2 * i) / 32768; return { sr, x };
}
const ataque = (x) => { let mx = 0; for (const v of x) mx = Math.max(mx, Math.abs(v)); return x.findIndex((v) => Math.abs(v) > 0.1 * mx); };
const DER = fs.readdirSync(DIR_M).map((f) => (f.match(/^bando-der-abre-(\d+)\.wav$/) || [])[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
const MUESTRA = new Map(DER.map((m) => [m, leerWav(`bando-der-abre-${m}.wav`)]));
/** Corre el worklet sobre `y` y devuelve en qué muestra confirmó `objetivo` cada camino (null = nunca), desde `t0`. */
function confirmaEn(y, sr, t0, objetivo, cands) {
  const env = []; let proc = null;
  vm.runInNewContext(fuenteWorklet(), { sampleRate: sr, Math, Float32Array, Map, Set, Array,
    AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => env.push([n, m]), onmessage: null }; } },
    registerProcessor: (_n, C) => { proc = new C(); } });
  proc.port.onmessage({ data: { cands: [...cands], maxN: 1, rapido: true } });
  let n = 0; for (; n + 128 <= y.length; n += 128) proc.process([[y.subarray(n, n + 128)]]);
  let rapido = null, lento = null; const hr = [], hl = [];
  for (const [en, m] of env) {
    if (m.r) { hr.push(m.r.includes(objetivo)); if (hr.length > 2) hr.shift(); if (rapido === null && en >= t0 && hr.length === 2 && hr.every(Boolean)) rapido = en; }
    else { hl.push((Array.isArray(m) ? m : m.notas).includes(objetivo)); if (hl.length > 5) hl.shift(); if (lento === null && en >= t0 && hl.filter(Boolean).length >= 3) lento = en; }
  }
  return { rapido, lento, aceptoOtra: env.some(([, m]) => m.r && m.r.includes(objetivo)) };
}
{
  const dr = [], dl = []; let falsos = 0, octavas = 0, pruebas = 0;
  for (let i = 0; i < DER.length; i += 3) for (const salto of [1, 2, -1, 12]) {
    const a = DER[i], b = a + salto; if (!MUESTRA.has(b)) continue;
    const A = MUESTRA.get(a), B = MUESTRA.get(b), sr = A.sr, la = Math.round(0.7 * sr), oa = ataque(A.x), ob = ataque(B.x);
    const y = new Float32Array(la + Math.min(B.x.length - ob, Math.round(0.6 * sr))); y.set(A.x.subarray(oa, oa + la)); y.set(B.x.subarray(ob, ob + y.length - la), la);
    const r = confirmaEn(y, sr, la, b, new Set(DER));
    if (r.rapido !== null) dr.push((r.rapido - la) / sr * 1000); if (r.lento !== null) dl.push((r.lento - la) / sr * 1000);
    // ¿aceptaría `b` si sonara sólo `a`? (la nota de al lado o la octava)
    pruebas++; if (confirmaEn(A.x.subarray(oa, oa + Math.round(0.9 * sr)), sr, 0, b, new Set(DER)).aceptoOtra) { if (salto === 12) octavas++; else falsos++; }   // muestras-1 (22-dic): con las grabaciones nuevas una nota (Re♯4) se lee un instante como su octava; `vale` de afinacion.js ya acepta la octava, así que no es un error de la pantalla
  }
  const med = (v) => { const s = [...v].sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
  console.log(`  escucha rápida: mediana ${Math.round(med(dr))} ms, la más lenta ${Math.round(Math.max(...dr))} ms · cuadro largo: mediana ${Math.round(med(dl))} ms · ${dr.length} cambios · falsos ${falsos}/${pruebas} (y ${octavas} octavas, que la pantalla acepta igual)`);
  t(`la escucha rápida reconoce la nota nueva del bandoneón real en ~${Math.round(med(dr))} ms (antes ~${Math.round(med(dl))} ms; ${dr.length} cambios de nota)`, () => {
    assert.ok(dr.length >= 30, "pocas pruebas: " + dr.length);
    assert.ok(med(dr) < 110, "mediana rápida " + med(dr));
    assert.ok(Math.max(...dr) < 200, "la más lenta " + Math.max(...dr));
    assert.ok(med(dl) > 2 * med(dr), "el camino largo es el de siempre: " + med(dl));
  });
  t(`la escucha rápida no acepta la nota esperada cuando suena otra (semitono o tono; la octava vale igual): ${falsos} de ${pruebas}`, () => { assert.equal(falsos, 0); });
}
t("sin {rapido:true} el worklet manda lo de siempre (la pestaña Bandoneón no cambia)", () => {
  const env = []; let proc = null;
  vm.runInNewContext(fuenteWorklet(), { sampleRate: SR, Math, Float32Array, Map, Set, Array,
    AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => env.push(m), onmessage: null }; } },
    registerProcessor: (_n, C) => { proc = new C(); } });
  proc.port.onmessage({ data: { cands: [...CANDS], maxN: 1 } });
  for (let i = 0; i < N + 3 * Math.round(SR * 0.07); i += 128) proc.process([[desafinada(62, 0, 128, i)]]);
  assert.ok(env.length > 0 && env.every((m) => Array.isArray(m)));
});
t("calib-3: la tecla más aguda (Si5, 988 Hz) se reconoce aunque suene más su octava (1976 Hz), como por el micrófono de un teléfono", () => {
  const SR2 = 48000, N2 = 4096, f0 = hz(83);
  const x = Float32Array.from({ length: N2 }, (_, i) => { const tt = i / SR2; return 0.005 * Math.sin(2 * Math.PI * f0 * tt) + 0.1 * Math.sin(2 * Math.PI * 2 * f0 * tt) + 0.02 * Math.sin(2 * Math.PI * 3 * f0 * tt); });
  const mag = espectroComoAnalizador(x, null, 0.3);
  const r = micEstimar(mag, SR2, N2, new Set(Array.from({ length: 17 }, (_, i) => 79 + i)), 1);
  assert.ok(r.length === 1 && (r[0] === 83 || r[0] === 95), "oyó " + r);
  assert.ok(Math.abs(micCents(mag, SR2, N2, r[0])) < 25, "y mide los cents de esa nota");
});

// ── calib-4 (14-dic-2026): el umbral de escucha — que el ruido de ambiente no cuente como una tecla tocada, y que tocar de verdad sí ──
{
  let semilla = 11; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 - 0.5; };
  const ruido = (amp, N2, sr) => Float32Array.from({ length: N2 }, (_, i) => amp * 2 * azar() + amp * 0.7 * Math.sin(2 * Math.PI * 100 * i / sr) + amp * 0.4 * Math.sin(2 * Math.PI * 233 * i / sr));
  const sr2 = 48000, N2 = 16384, cands2 = new Set(Array.from({ length: 30 }, (_, i) => 50 + i));
  const hayNota = (x, u) => micEstimar(espectroComoAnalizador(x, null, 0.3), sr2, N2, cands2, 1, u === undefined ? undefined : pisoDe(u), u === undefined ? undefined : promDe(u)).length > 0;
  t("sin umbral (como antes) un sonido bajito del ambiente —una voz, una tele lejana— se toma por la nota; con el umbral inicial no", () => {
    const voz = Float32Array.from({ length: N2 }, (_, i) => 0.01 * Math.sin(2 * Math.PI * hz(69) * i / sr2) + 0.004 * Math.sin(2 * Math.PI * hz(69) * 2 * i / sr2));
    assert.ok(hayNota(voz), "el detector de antes lo cuenta"); assert.ok(!hayNota(voz, UMBRAL_INICIAL), "con el umbral, no");
  });
  t("con el umbral inicial, ese mismo ruido de ambiente ya no cuenta", () => { for (const a of [0.01, 0.03, 0.06]) assert.ok(!hayNota(ruido(a, N2, sr2), UMBRAL_INICIAL), "amp " + a); });
  t("con el umbral inicial, el silencio y el ruido muy bajito tampoco", () => { assert.ok(!hayNota(new Float32Array(N2), UMBRAL_INICIAL)); assert.ok(!hayNota(ruido(0.001, N2, sr2), UMBRAL_INICIAL)); });
  t("con el umbral inicial, las notas reales del bandoneón se siguen reconociendo (toda la mano derecha)", () => {
    let falla = [];
    for (const [m, { sr, x }] of MUESTRA) { const a = Math.floor(sr * 0.5), fr = espectroComoAnalizador(x.slice(a, a + N2), null, 0.3), r = micEstimar(fr, sr, N2, new Set(Array.from({ length: 9 }, (_, i) => m - 4 + i).concat([m - 12, m + 12])), 1, pisoDe(UMBRAL_INICIAL), promDe(UMBRAL_INICIAL)); if (!r.length || (r[0] !== m && Math.abs(r[0] - m) !== 12)) falla.push(m + "→" + r[0]); }
    assert.deepEqual(falla, [], "no reconoció: " + falla.join(" "));
  });
  t("una nota real con ruido de ambiente encima se reconoce igual (el ruido no tapa la tecla)", () => {
    const [m, { sr, x }] = [...MUESTRA][Math.floor(MUESTRA.size / 2)]; const a = Math.floor(sr * 0.5), amb = ruido(0.004, N2, sr);
    const y = Float32Array.from({ length: N2 }, (_, i) => x[a + i] + amb[i]);
    const r = micEstimar(espectroComoAnalizador(y, null, 0.3), sr, N2, new Set([m - 2, m - 1, m, m + 1, m + 2]), 1, pisoDe(UMBRAL_INICIAL), promDe(UMBRAL_INICIAL));
    assert.deepEqual(r, [m]);
  });
  t("el umbral más alto exige más: una nota bajita pasa con el umbral inicial y no con el máximo", () => {
    const [m, { sr, x }] = [...MUESTRA][3]; const a = Math.floor(sr * 0.5), y = Float32Array.from({ length: N2 }, (_, i) => x[a + i] * 0.3);
    const lee = (u) => micEstimar(espectroComoAnalizador(y, null, 0.3), sr, N2, new Set([m - 1, m, m + 1]), 1, pisoDe(u), promDe(u)).length;
    assert.ok(lee(UMBRAL_INICIAL) === 1 && lee(100) === 0);
  });
  t("«Ajustar al ambiente» deja el piso por encima del ruido medido (y nunca por debajo del mínimo)", () => {
    for (const r of [0, 4e-4, 2e-3, 6e-3, 1.5e-2]) { const u = umbralParaRuido(r); assert.ok(pisoDe(u) >= Math.min(3e-2, 2.4 * r) - 1e-9 && u >= 0 && u <= 100, `ruido ${r} → ${u}`); }
    assert.equal(umbralParaRuido(0), 0); assert.equal(pisoDe(0), 1e-3); assert.ok(Math.abs(pisoDe(100) - 3e-2) < 1e-9);
  });
  t("el medidor: micNivel es el pico más alto del espectro y el worklet lo manda con cada cuadro", () => {
    const x = Float32Array.from({ length: N2 }, (_, i) => 0.5 * Math.sin(2 * Math.PI * 440 * i / sr2));
    assert.ok(cerca(micNivel(espectroComoAnalizador(x, null, 0.3), sr2, N2), 0.105, 0.01));
    assert.ok(/nivel: micNivel/.test(fuenteWorklet()));
  });
}

// ── calib-5 (14-dic-2026): una tecla grave que por el micrófono del teléfono llega sin fundamental (Do2 cerrando) ──
{
  let semilla = 5; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 - 0.5; };
  const SR3 = 48000, N3 = 16384;
  const suena = (midi, amps, aire = 0.004) => espectroComoAnalizador(Float32Array.from({ length: N3 }, (_, i) => { const tt = i / SR3; let v = aire * azar(); amps.forEach((a, k) => { v += a * Math.sin(2 * Math.PI * hz(midi) * (k + 1) * tt); }); return v; }), null, 0.3);
  const SIN_FUND = [0.0005, 0.03, 0.05, 0.04, 0.03], cands3 = new Set([32, 33, 34, 35, 36, 37, 38, 39, 40, 44, 45, 46, 47, 48, 49, 50]);
  t("sin fundamental, micEstimar solo no la ve (es el caso de la tecla que no se reconocía)", () => { assert.deepEqual(micEstimar(suena(48, SIN_FUND), SR3, N3, cands3, 1), []); });
  t("sabiendo qué nota se espera (Do2), el peine de armónicos de su octava real la reconoce (con y sin umbral)", () => {
    for (const u of [undefined, UMBRAL_INICIAL]) assert.equal(micEsperada(suena(48, SIN_FUND), SR3, N3, 36, u === undefined ? undefined : pisoDe(u), u === undefined ? undefined : promDe(u)), 48);
  });
  t("y mide bien sus cents aunque falte la fundamental (una nota 20 ¢ alta)", () => {
    const m = Math.round(48), f = (hz(m) * Math.pow(2, 20 / 1200));
    const mag = espectroComoAnalizador(Float32Array.from({ length: N3 }, (_, i) => { const tt = i / SR3; let v = 0.004 * azar(); SIN_FUND.forEach((a, k) => { v += a * Math.sin(2 * Math.PI * f * (k + 1) * tt); }); return v; }), null, 0.3);
    assert.ok(Math.abs(micCents(mag, SR3, N3, 48) - 20) < 6, "cents " + micCents(mag, SR3, N3, 48));
  });
  t("no la da por tocada si suena OTRA nota (Sol2, Do4, Mi2 o Si1 al lado), ni con silencio ni con ruido de ambiente", () => {
    for (const otra of [43, 60, 40, 41, 35, 55]) assert.equal(micEsperada(suena(otra, SIN_FUND), SR3, N3, 36, pisoDe(UMBRAL_INICIAL), promDe(UMBRAL_INICIAL)), null, "sonando " + otra);
    assert.equal(micEsperada(suena(48, [0, 0, 0, 0, 0], 0), SR3, N3, 36, pisoDe(UMBRAL_INICIAL), promDe(UMBRAL_INICIAL)), null);
    assert.equal(micEsperada(suena(48, [0, 0, 0, 0, 0], 0.03), SR3, N3, 36, pisoDe(UMBRAL_INICIAL), promDe(UMBRAL_INICIAL)), null);
  });
  t("con la fundamental bien presente, micEsperada y micEstimar coinciden (nada cambia para las teclas normales)", () => {
    const n = suena(48, [0.1, 0.08, 0.05, 0.03, 0.02]); assert.deepEqual(micEstimar(n, SR3, N3, cands3, 1), [48]); assert.equal(micEsperada(n, SR3, N3, 36), 48);
  });
  t("el medidor dice qué oye: micPico encuentra la frecuencia más fuerte", () => {
    const p = micPico(suena(48, SIN_FUND), SR3, N3); assert.ok(Math.abs(p.f - 2 * hz(48) * 1.5) < 6 || Math.abs(p.f - hz(48) * 3) < 6, "pico " + p.f); assert.ok(p.v > 0.005);
  });
  t("el worklet usa la nota esperada cuando no oye nada más", () => {
    const x = Float32Array.from({ length: N3 + 4096 }, (_, i) => { const tt = i / SR3; let v = 0; SIN_FUND.forEach((a, k) => { v += a * Math.sin(2 * Math.PI * hz(48) * (k + 1) * tt); }); return v; });
    const env = []; let proc = null;
    vm.runInNewContext(fuenteWorklet(), { sampleRate: SR3, Math, Float32Array, Map, Set, Array, AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => env.push(m), onmessage: null }; } }, registerProcessor: (_n, C) => { proc = new C(); } });
    proc.port.onmessage({ data: { cands: [...cands3], maxN: 1, cents: true, esperada: 36 } });
    for (let n = 0; n + 128 <= x.length; n += 128) proc.process([[x.subarray(n, n + 128)]]);
    assert.ok(env.some((m) => m.notas && m.notas.includes(48)), "no confirmó la nota esperada");
  });
}

// ── calib-5: una tecla que suena MUY fuera de lo esperado (Do2 cerrando que suena Si3) se oye igual, con todas las notas, cuando el sonido es sostenido ──
{
  const SR4 = 48000, N4 = 16384, TODAS4 = new Set(Array.from({ length: 73 }, (_, i) => 28 + i)), CERCA = new Set([32, 33, 34, 35, 36, 37, 38, 39, 40, 44, 45, 46, 47, 48, 49, 50]);
  const x = Float32Array.from({ length: N4 + 4096 }, (_, i) => { const tt = i / SR4; let v = 0; [0.1, 0.07, 0.04, 0.02].forEach((a, k) => { v += a * Math.sin(2 * Math.PI * hz(59) * (k + 1) * tt); }); return v; });
  const corre = (cfg) => { const env = []; let proc = null;
    vm.runInNewContext(fuenteWorklet(), { sampleRate: SR4, Math, Float32Array, Map, Set, Array, AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => env.push(m), onmessage: null }; } }, registerProcessor: (_n, C) => { proc = new C(); } });
    proc.port.onmessage({ data: { maxN: 1, cents: true, ...cfg } });
    for (let n = 0; n + 128 <= x.length; n += 128) proc.process([[x.subarray(n, n + 128)]]);
    return env.filter((m) => m.notas && m.notas.length).map((m) => m.notas[0]); };
  t("buscando sólo cerca de Do2, un Si3 sostenido no se oye", () => { assert.deepEqual(corre({ cands: [...CERCA], esperada: 36 }), []); });
  t("con todas las notas de reserva, el Si3 sostenido se oye (y es lo que se ofrece registrar)", () => {
    const r = corre({ cands: [...CERCA], esperada: 36, amplias: [...TODAS4] });
    assert.ok(r.length >= 1 && r.every((m) => m === 59), "oyó " + [...new Set(r)]);
  });
  t("y si suena lo esperado, no se mete: manda la búsqueda de cerca", () => {
    const y = Float32Array.from({ length: N4 + 4096 }, (_, i) => { const tt = i / SR4; let v = 0; [0.1, 0.07, 0.04, 0.02].forEach((a, k) => { v += a * Math.sin(2 * Math.PI * hz(48) * (k + 1) * tt); }); return v; });
    const env = []; let proc = null;
    vm.runInNewContext(fuenteWorklet(), { sampleRate: SR4, Math, Float32Array, Map, Set, Array, AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => env.push(m), onmessage: null }; } }, registerProcessor: (_n, C) => { proc = new C(); } });
    proc.port.onmessage({ data: { cands: [...CERCA], maxN: 1, cents: true, esperada: 36, amplias: [...TODAS4] } });
    for (let n = 0; n + 128 <= y.length; n += 128) proc.process([[y.subarray(n, n + 128)]]);
    const r = env.filter((m) => m.notas && m.notas.length).map((m) => m.notas[0]); assert.ok(r.length && r.every((m) => m === 48), "oyó " + [...new Set(r)]);
  });
}
console.log(`${ok} pasadas, ${mal} fallidas`);
process.exit(mal ? 1 : 0);
