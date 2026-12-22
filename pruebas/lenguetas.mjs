// pruebas/lenguetas.mjs — el La de referencia (shared/audio/referencia.js, mic.js con `ref`) y el asistente de afinado de lengüetas (shared/bandoneon/lenguetas.js), con node a secas.
// Lo que cuida: que la escucha reconozca y mida contra el La del bandoneón (440, 443, 446…) y no sólo contra 440; que lo guardado siga siendo contra 440; y que de una nota con DOS lengüetas se
// digan las dos alturas, cuál está floja y si hay que subirla o bajarla (con señales sintéticas de dos lengüetas, 6 armónicos y ruido), y que lo que no se puede separar se diga sin inventar.
import assert from "node:assert/strict";
import { REF_MIN, REF_MAX, entreRef, centsDeRef, refDeCents, hzDe, contraRef, aAbsolutos } from "../src/shared/audio/referencia.js";
import { micEstimar, micCents, micEsperada, fftEnLugar } from "../src/shared/audio/mic.js";
import { VENTANA, analizarLenguetas, diagnostico } from "../src/shared/bandoneon/lenguetas.js";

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

t("dos lengüetas de una nota: se dicen las dos alturas y cuál hay que subir o bajar", () => {
  for (const [midi, ref, a, b] of [[69, 440, -10, 4], [57, 443, 0, 6], [48, 440, -6, 8], [76, 446, 3, 15]]) {
    const m = espectro(midi, ref, [{ cents: a }, { cents: b, a: 0.9 }], VENTANA), an = analizarLenguetas(m, sr, VENTANA, midi, ref);
    assert.ok(an && an.resueltas, `nota ${midi}: se separan`);
    near(an.lenguetas[0].cents, a, 1.5, `grave de ${midi}`); near(an.lenguetas[1].cents, b, 1.5, `aguda de ${midi}`);
    assert.ok(an.batido > 0);
  }
});
t("dos lengüetas casi juntas (5 centésimas, ~1 Hz) se separan con los armónicos altos", () => {
  const m = espectro(69, 440, [{ cents: 0 }, { cents: 5 }], VENTANA), an = analizarLenguetas(m, sr, VENTANA, 69, 440);
  assert.ok(an.resueltas && an.armonicos.some((h) => h >= 3), "usó un armónico alto: " + an.armonicos);
  near(an.lenguetas[1].cents - an.lenguetas[0].cents, 5, 1.5);
});
t("el diagnóstico: la que se aparta más, subir o bajar, y «bien» dentro de la tolerancia", () => {
  const m = espectro(69, 443, [{ cents: -14 }, { cents: 2 }], VENTANA), an = analizarLenguetas(m, sr, VENTANA, 69, 443);
  const d = diagnostico(an, { modo: "par", tolerancia: 5 });
  assert.equal(d.length, 2); assert.equal(d[0].accion, "subir"); near(d[0].pide, 14, 1.5); assert.equal(d[0].peor, true);
  assert.equal(d[1].accion, "bien"); assert.equal(d[1].peor, false);
  const e = diagnostico(an, { modo: "par", tolerancia: 20 }); assert.ok(e.every((x) => x.accion === "bien"));
  const alta = analizarLenguetas(espectro(69, 440, [{ cents: 0 }, { cents: 18 }], VENTANA), sr, VENTANA, 69, 440);
  const f = diagnostico(alta, { modo: "par" }); assert.equal(f[1].accion, "bajar"); near(f[1].pide, 18, 1.5);
});
t("con batido pedido (la grave exacta y la aguda unos Hz arriba) se mide contra eso, no contra «las dos iguales»", () => {
  const m = espectro(69, 440, [{ cents: 0 }, { cents: 1200 * Math.log2((440 + 3) / 440) }], VENTANA), an = analizarLenguetas(m, sr, VENTANA, 69, 440);
  assert.ok(diagnostico(an, { modo: "batido", batidoHz: 3, tolerancia: 4 }).every((x) => x.accion === "bien"), "con 3 Hz de batido está bien");
  assert.equal(diagnostico(an, { modo: "par", tolerancia: 4 })[1].accion, "bajar", "sin batido, la aguda sobra");
});
t("una sola lengüeta, o dos que no se separan, se dicen como «juntas»: nada inventado", () => {
  const una = analizarLenguetas(espectro(69, 440, [{ cents: 9 }], VENTANA), sr, VENTANA, 69, 440);
  assert.equal(una.resueltas, false); assert.equal(una.lenguetas.length, 1); near(una.lenguetas[0].cents, 9, 1.5);
  const d = diagnostico(una, { modo: "par" }); assert.equal(d.length, 1); assert.equal(d[0].cual, "juntas"); assert.equal(d[0].peor, false);
  const pegadas = analizarLenguetas(espectro(69, 440, [{ cents: 0 }, { cents: 0.4 }], VENTANA), sr, VENTANA, 69, 440);
  assert.equal(pegadas.resueltas, false);
  assert.equal(analizarLenguetas(new Float32Array(VENTANA / 2), sr, VENTANA, 69, 440), null, "silencio: nada");
  assert.deepEqual(diagnostico(null), []);
});

console.log(`\n  ${ok} pasan, ${mal} fallan`);
process.exit(mal ? 1 : 0);
