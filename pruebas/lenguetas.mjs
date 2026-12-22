// pruebas/lenguetas.mjs — el La de referencia (shared/audio/referencia.js, mic.js con `ref`) y el asistente de afinado de lengüetas (shared/bandoneon/lenguetas.js), con node a secas.
// Lo que cuida: que la escucha reconozca y mida contra el La del bandoneón (440, 443, 446…) y no sólo contra 440; que lo guardado siga siendo contra 440; y que de una nota con DOS lengüetas,
// una octava una de otra, se diga la altura de cada una y si hay que subirla o bajarla (con señales inventadas y con las grabaciones del bandoneón), que lo medido quede fijo y la hoja.
import assert from "node:assert/strict";
import fs from "node:fs";
import { REF_MIN, REF_MAX, entreRef, centsDeRef, refDeCents, hzDe, contraRef, aAbsolutos } from "../src/shared/audio/referencia.js";
import { micEstimar, micCents, micEsperada, fftEnLugar } from "../src/shared/audio/mic.js";
import { SIN_MEDIR, VENTANA, analizarLenguetas, anotar, diagnostico, laDelInstrumento, leerHoja, notaDeAbajo, seguir, soltar } from "../src/shared/bandoneon/lenguetas.js";

let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };
const sr = 48000, near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m || ""} ${a} vs ${b} (±${tol})`);

// Una nota de lengüetas: cada una {cents: contra el La `ref`, a: amplitud}, 6 armónicos que decaen, y ruido. Devuelve el espectro (Hann, |X|/N·4).
function espectro(midi, ref, lenguetas, N, ruido = 0.02) {
  const re = new Float64Array(N), im = new Float64Array(N);
  const fs = lenguetas.map((l) => ref * Math.pow(2, (midi - 69) / 12) * Math.pow(2, l.cents / 1200));
  for (let i = 0; i < N; i++) {
    let v = 0; for (let j = 0; j < fs.length; j++) for (let h = 1; h <= 6; h++) v += (lenguetas[j].a || 1) * Math.sin(2 * Math.PI * fs[j] * h * i / sr) / h;
    v += ruido * (Math.sin(i * 12.9898) * 43758.5453 % 1);   // ruido determinista
    re[i] = v * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
  }
  fftEnLugar(re, im); const m = new Float32Array(N / 2); for (let k = 0; k < N / 2; k++) m[k] = Math.hypot(re[k], im[k]) / N * 4; return m;
}

t("el La de referencia: se limita a 430–450 Hz, y 446 son +23,5 centésimas sobre 440", () => {
  assert.equal(entreRef(446), 446); assert.equal(entreRef(500), REF_MAX); assert.equal(entreRef(100), REF_MIN); assert.equal(entreRef("hola"), 440); assert.equal(entreRef(443.26), 443.3);
  near(centsDeRef(446), 23.5, 0.1); near(centsDeRef(443), 11.7, 0.1); assert.equal(centsDeRef(440), 0);
  assert.equal(refDeCents(0), 440); near(refDeCents(23.5), 446, 0.1); near(hzDe(69, 443), 443, 1e-9); near(hzDe(57, 446), 223, 1e-9);
});
t("lo guardado va siempre contra 440, lo que se ve va contra el La de hoy (y se vuelve atrás sin pérdida)", () => {
  near(aAbsolutos(0, 446), 23.5, 0.2); near(contraRef(23.5, 446), 0, 0.2); assert.equal(contraRef(aAbsolutos(7.3, 443), 443), 7.3); assert.equal(aAbsolutos(5, 440), 5);
  assert.ok(Number.isNaN(aAbsolutos(NaN, 446)));
});
t("la escucha reconoce y mide una nota de un bandoneón a 446 cuando se le dice el La (y sigue sin errar con 440)", () => {
  const N = 16384;
  for (const midi of [50, 63, 76]) {
    const cands = new Set([midi - 2, midi - 1, midi, midi + 1, midi + 2]);
    for (const [ref, desfase] of [[440, 0], [446, 0], [443, 5], [438, -8]]) {   // desfase: lo que la tecla se aparta del La del bandoneón
      const m = espectro(midi, ref, [{ cents: desfase }], N);
      assert.deepEqual(micEstimar(m, sr, N, cands, 1, 1e-3, 0, ref), [midi], `nota ${midi} a ${ref}`);
      near(micCents(m, sr, N, midi, ref), desfase, 1.2, `cents de ${midi} a ${ref}`);
    }
  }
  const m = espectro(63, 446, [{ cents: 0 }], 16384);
  near(micCents(m, sr, 16384, 63), 23.5, 1.2, "sin decir el La, mide contra 440");
  assert.equal(micEsperada(m, sr, 16384, 63, 1e-3, 0, 446) !== null, true);
});
t("un bandoneón con el La en 446 y una tecla 30 centésimas floja (+53 contra 440) ya no se pierde si se dice el La", () => {
  const N = 16384, midi = 72, cands = new Set([71, 72, 73]), m = espectro(midi, 446, [{ cents: -30 }], N);
  assert.deepEqual(micEstimar(m, sr, N, cands, 1, 1e-3, 0, 446), [midi]);
  near(micCents(m, sr, N, midi, 446), -30, 1.5);
});

// Una nota del bandoneón: la lengüeta grave y la aguda, UNA OCTAVA ARRIBA. `pesos`: cuán fuerte cada armónico de la grave (el micrófono de un teléfono casi no oye el primero de una nota baja).
function nota(midi, ref, grave, aguda, { a = 1, b = 1, pesos = [1, 0.6, 0.8, 0.4, 0.3, 0.2, 0.2], ruido = 0.02 } = {}) {
  const N = VENTANA, re = new Float64Array(N), im = new Float64Array(N), f = ref * Math.pow(2, (midi - 69) / 12), f1 = f * Math.pow(2, grave / 1200), f2 = 2 * f * Math.pow(2, aguda / 1200);
  for (let i = 0; i < N; i++) {
    let v = 0;
    for (let h = 1; h <= 7; h++) { if (f1 * h < sr / 2) v += a * pesos[h - 1] * Math.sin(2 * Math.PI * f1 * h * i / sr + h); if (h < 5 && f2 * h < sr / 2) v += b / h * Math.sin(2 * Math.PI * f2 * h * i / sr + 2 * h); }
    v += ruido * (Math.sin(i * 12.9898) * 43758.5453 % 1); re[i] = v * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
  }
  fftEnLugar(re, im); const m = new Float32Array(N / 2); for (let k = 0; k < N / 2; k++) m[k] = Math.hypot(re[k], im[k]) / N * 4; return m;
}
const mide = (m, midi, ref = 440, o) => analizarLenguetas(m, sr, VENTANA, midi, ref, o);

t("las dos lengüetas están a una octava: se dice la altura de cada una contra la suya", () => {
  for (const [midi, ref, a, b] of [[69, 440, -10, 4], [57, 443, 0, 9], [45, 440, -6, 12], [76, 446, 3, 15], [64, 440, 12, -7], [88, 440, -8, 2]]) {
    const an = mide(nota(midi, ref, a, b), midi, ref);
    assert.equal(an.lenguetas.length, 2); assert.equal(an.justa, false, "nota " + midi);
    near(an.lenguetas[0].cents, a, 1.5, `grave de ${midi}`); near(an.lenguetas[1].cents, b, 1.5, `aguda de ${midi}`);
    near(an.lenguetas[1].hz / an.lenguetas[0].hz, 2 * Math.pow(2, (b - a) / 1200), 0.003, "la aguda es la de la octava");
  }
});
t("la aguda más alta o más baja que la grave no se confunde: nunca se cambia una por otra", () => {
  for (const [a, b] of [[0, 14], [0, -14], [14, 0], [-14, 0]]) for (const fuerza of [0.4, 1, 2.5]) { const an = mide(nota(62, 440, a, b, { b: fuerza }), 62); near(an.lenguetas[0].cents, a, 1.5, "grave"); near(an.lenguetas[1].cents, b, 2, "aguda " + fuerza); }
});
t("a la octava justa se dice que están justas, y una diferencia muy chica no se exagera", () => {
  const an = mide(nota(69, 440, 6, 6), 69); assert.equal(an.justa, true); near(an.lenguetas[0].cents, 6, 1); near(an.lenguetas[1].cents, 6, 1);
  const p = mide(nota(69, 440, 0, 1), 69); near(p.lenguetas[1].cents, 0.5, 1.5);
});
t("un teléfono que casi no oye el primer armónico de una nota baja: igual mide, y no la confunde con la octava ni con la quinta de más arriba", () => {
  const m = nota(43, 440, -9, 3, { pesos: [0.02, 0.5, 1, 0.4, 0.5, 0.3, 0.3] }), an = mide(m, 43);
  near(an.lenguetas[0].cents, -9, 1.5); near(an.lenguetas[1].cents, 3, 2.5);
  assert.equal(notaDeAbajo(m, sr, VENTANA, 43 + 12), 43); assert.equal(notaDeAbajo(m, sr, VENTANA, 43 + 19), 43); assert.equal(notaDeAbajo(m, sr, VENTANA, 43), 43);
  assert.equal(notaDeAbajo(nota(64, 440, 0, 5), sr, VENTANA, 64), 64, "una nota bien oída no se baja");
});
t("una sola lengüeta (la otra tapada): se dice la que suena, sea la grave o la de la octava", () => {
  const g = mide(nota(60, 440, -12, 0, { b: 0 }), 60, 440, { una: true }); assert.equal(g.sola, true); assert.equal(g.lenguetas.length, 1); near(g.lenguetas[0].cents, -12, 1);
  const a = mide(nota(60, 440, 0, 9, { a: 0 }), 60, 440, { una: true }); assert.equal(a.midi, 72); near(a.lenguetas[0].cents, 9, 1); near(a.lenguetas[0].hz, 2 * 261.63 * Math.pow(2, 9 / 1200), 0.5);
  assert.equal(diagnostico(g)[0].cual, "sola"); assert.equal(mide(new Float32Array(VENTANA / 2), 69), null, "silencio: nada");
});
t("el diagnóstico: subir o bajar, cuánto, y la que se aparta más", () => {
  const d = diagnostico(mide(nota(69, 443, -14, 2), 69, 443));
  assert.deepEqual(d.map((x) => [x.cual, x.accion, x.peor]), [["grave", "subir", true], ["aguda", "bien", false]]); near(d[0].pide, 14, 1.5); assert.equal(d[0].cuanto, "un poco");
  assert.ok(diagnostico(mide(nota(69, 443, -14, 2), 69, 443), { tolerancia: 20 }).every((x) => x.accion === "bien" && !x.peor));
  const e = diagnostico({ lenguetas: [{ hz: 1, cents: 40 }, { hz: 2, cents: 6 }] }); assert.deepEqual(e.map((x) => x.accion + " " + x.cuanto), ["bajar mucho", "bajar apenas"]); assert.deepEqual(diagnostico(null), []);
});

const L = (midi, a, b, nivel = 1) => ({ nivel, an: { midi, ref: 440, objetivo: 440, sola: false, justa: false, lenguetas: [{ hz: 440, cents: a }, { hz: 880, cents: b }] } });
t("lo medido queda al soltar la nota: sólo lo reemplaza otra nota, oída dos veces", () => {
  let e = SIN_MEDIR; for (const x of [L(69, -3, 40, 0.2), L(69, -10, 5), L(69, -10.4, 5.2), L(69, -9.8, 5.1)]) e = seguir(e, x);
  assert.equal(e.muestra.lista, true); near(e.muestra.lenguetas[0].cents, -10, 0.01); near(e.muestra.lenguetas[1].cents, 5.1, 0.11, "la lectura del arranque, floja, no cuenta");
  const quieta = e.muestra; e = seguir(e, { nivel: 0, an: null }); e = seguir(e, { nivel: 0, an: null }); assert.equal(e.sonando, false); assert.equal(e.muestra, quieta);
  e = seguir(e, L(71, 1, 1)); assert.equal(e.muestra, quieta, "un ruido suelto no la borra"); e = seguir(e, L(71, 1, 1)); assert.equal(e.muestra.midi, 71); assert.equal(e.muestra.lista, false);
  assert.equal(soltar(e).muestra.midi, 71);
});
t("si las lecturas bailan, no se da por lista", () => { let e = SIN_MEDIR; for (const c of [-10, 4, -2]) e = seguir(e, L(60, c, 0)); assert.equal(e.muestra.lista, false); });
t("si todas las notas se apartan parecido, propone el La del bandoneón; si son pocas o están bien, no", () => {
  const m = (c, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [60 + i, [c + (i % 3) - 1, c + (i % 2)]]));
  assert.equal(laDelInstrumento(m(10, 6), 440), 442.5); assert.equal(laDelInstrumento(m(10, 4), 440), null); assert.equal(laDelInstrumento(m(1, 8), 440), null);
  assert.equal(laDelInstrumento({ ...m(0, 6), 80: [40, 45] }, 440), null, "una muy desafinada no corre el La");
});
t("la hoja: se anota arriba, se guarda y se lee limpia", () => {
  const an = mide(nota(69, 440, -12, 3), 69); let h = anotar([], { id: 1, an, filas: diagnostico(an), mano: "der", fuelle: "abre" }); h = anotar(h, { id: 2, an, filas: diagnostico(an), mano: "der", fuelle: "cierra" });
  assert.deepEqual(h.map((x) => x.id), [2, 1]); assert.deepEqual(leerHoja(JSON.stringify(h)), h);
  assert.deepEqual(leerHoja("roto{"), []); assert.deepEqual(leerHoja('{"a":1}'), []); assert.equal(leerHoja(JSON.stringify([{ midi: "x" }, null, ...h])).length, 2);
});
t("con las grabaciones del bandoneón: reconoce la nota, y las dos mitades de cada grabación dan lo mismo", () => {
  const D = new URL("../public/muestras-originales/", import.meta.url), NOTAS = new Set(Array.from({ length: 61 }, (_, i) => 36 + i)), dif = [], N = VENTANA; let n = 0;
  for (const f of fs.readdirSync(D).filter((x) => /-(38|41|45|50|54|58|62|67|71|74|80|86|92)\.wav$/.test(x))) {
    const b = fs.readFileSync(new URL(f, D)); let p = 12, fr = 0, ch = 1, bits = 16, d = null;
    while (p < b.length - 8) { const id = b.toString("latin1", p, p + 4), l = b.readUInt32LE(p + 4); if (id === "fmt ") { ch = b.readUInt16LE(p + 10); fr = b.readUInt32LE(p + 12); bits = b.readUInt16LE(p + 22); } if (id === "data") d = b.subarray(p + 8, p + 8 + l); p += 8 + l + (l & 1); }
    assert.equal(bits, 16, f); const largo = Math.floor(d.length / 2 / ch), midi = Number(f.match(/-(\d+)\.wav/)[1]);
    const esp = (o, M) => { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < M; i++) re[i] = d.readInt16LE((i + o) * 2 * ch) / 32768 * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (M - 1))); fftEnLugar(re, im); const m = new Float32Array(N / 2); for (let k = 0; k < N / 2; k++) m[k] = Math.hypot(re[k], im[k]) / N * 4; return m; };
    const M = Math.min(largo, N), M2 = Math.min(N, Math.floor(largo * 0.7)), todo = esp((largo - M) >> 1, M); n++;
    assert.equal(notaDeAbajo(todo, fr, N, micEstimar(todo, fr, N, NOTAS, 1, 0, 0, 440)[0]), midi, "la nota de " + f);
    const x = analizarLenguetas(esp(0, M2), fr, N, midi), y = analizarLenguetas(esp(largo - M2, M2), fr, N, midi); for (const k of [0, 1]) dif.push(Math.abs(x.lenguetas[k].cents - y.lenguetas[k].cents));
  }
  dif.sort((a, b) => a - b); assert.ok(n >= 15, "grabaciones: " + n); assert.ok(dif[dif.length >> 1] < 0.6 && dif[Math.floor(dif.length * 0.9)] < 3, `mediana ${dif[dif.length >> 1]}, 90 % ${dif[Math.floor(dif.length * 0.9)]}`);
});

console.log(`\n  ${ok} pasan, ${mal} fallan`);
process.exit(mal ? 1 : 0);
