// pruebas/capas.mjs — la cuenta de las capas de Ejecución (capas-1), sin sonido ni navegador.   node pruebas/capas.mjs
import assert from "node:assert/strict";
import { INICIAL, MAX_CAPAS, anotar, anotarAire, cerrar, largo, limpiar, manoDe, nuevaToma, ocurrencias, soltar } from "../src/shared/bandoneon/capas.js";
let n = 0; const caso = (t, f) => { f(); n++; console.log("✓ " + t); };
const C = { ...INICIAL, bpm: 60, pulsos: 2, compases: 2 }, L = largo(C);   // a 60, un tiempo es un segundo
const toma = (desde = 0) => nuevaToma(1, desde, 0.8);

caso("cada nota vuelve a sonar una sola vez por vuelta, aunque el reloj avance de a pedacitos", () => {
  const notas = [{ t: 0 }, { t: 0.75 }, { t: 3.9 }], en = [];
  for (let a = 0; a < 12; a += 0.13) ocurrencias(notas, L, a, Math.min(12, a + 0.13)).forEach((o) => en.push(Math.round(o.en * 100) / 100));
  assert.deepEqual(en, [0, 0.75, 3.9, 4, 4.75, 7.9, 8, 8.75, 11.9]);
});
caso("una capa recién grabada no suena antes de su vuelta", () => assert.deepEqual(ocurrencias([{ t: 1 }], L, 0, 9, 4).map((o) => o.en), [5]));
caso("una capa corrida suena antes o después, dando la vuelta", () => {
  assert.deepEqual(ocurrencias([{ t: 0 }], L, 0, 8, 0, -0.05).map((o) => Math.round(o.en * 100) / 100), [3.95, 7.95]);
  assert.deepEqual(ocurrencias([{ t: 3.98 }], L, 0, 8, 0, 0.05).map((o) => Math.round(o.en * 100) / 100), [0.03, 4.03]);
});
caso("lo tocado queda con su tiempo y su duración, desde el comienzo de la vuelta", () => {
  const t = toma(8); anotar(t, C, "L05", "abre", 9.5); soltar(t, C, "L05", 10.25);
  assert.deepEqual(cerrar(t, C).notas, [{ b: "L05", f: "abre", t: 1.5, d: 0.75 }]);
});
caso("quien se adelanta un poco al 1 entra en el 1; mucho antes no se graba", () => {
  const t = toma(4); assert.equal(anotar(t, C, "L05", "abre", 3.5), null); assert.equal(anotar(t, C, "L05", "abre", 3.9).t, 0);
});
caso("el 1 de la vuelta siguiente, tocado apenas antes, no ensucia el final", () => { const t = toma(); assert.equal(anotar(t, C, "L05", "abre", 3.95), null); assert.ok(anotar(t, C, "L05", "abre", 3.75)); });
caso("lo que sigue apretado al terminar llega justo hasta el final", () => { const t = toma(); anotar(t, C, "R10", "cierra", 3); assert.equal(cerrar(t, C).notas[0].d, 1); });
caso("si se suelta después del final, no se pasa", () => { const t = toma(); anotar(t, C, "R10", "cierra", 3); soltar(t, C, "R10", 6); assert.equal(t.notas[0].d, 1); });
caso("sin notas no hay capa", () => assert.equal(cerrar(toma(), C), null));
caso("un acorde y la misma tecla repetida se anotan bien", () => {
  const t = toma(); for (const b of ["L05", "L06", "L07"]) anotar(t, C, b, "abre", 1); assert.equal(anotar(t, C, "L05", "abre", 1.1), null);
  soltar(t, C, "L05", 1.4); assert.ok(anotar(t, C, "L05", "abre", 1.5)); assert.equal(t.notas.length, 4);
});
caso("la presión del fuelle queda anotada, sin repetir lo que no cambia", () => {
  const t = toma(4); anotarAire(t, C, 0.6, 3); anotarAire(t, C, 0.605, 4.5); anotarAire(t, C, 0.3, 5); anotarAire(t, C, 0.9, 8.2);
  assert.deepEqual(t.aire, [{ t: 0, v: 0.6 }, { t: 1, v: 0.3 }]);
});
caso("de qué mano es cada capa", () => { const k = (...b) => manoDe({ notas: b.map((x) => ({ b: x })) }); assert.deepEqual([k("L01"), k("R01"), k("L01", "R01")], ["izq", "der", "ambas"]); });
caso("lo guardado roto nunca rompe la pantalla", () => {
  for (const g of [null, 7, "x", { capas: 3 }, { capas: [null, { notas: [null, { b: "X" }] }] }, { bpm: "a", pulsos: 9 }]) assert.deepEqual(limpiar(g), INICIAL);
  const muchas = Array.from({ length: 9 }, (_, i) => ({ id: i + 1, notas: [{ b: "L05", f: "abre", t: 0, d: 99 }] })), r = limpiar({ capas: muchas });
  assert.equal(r.capas.length, MAX_CAPAS); assert.equal(r.capas[0].notas[0].d, largo(INICIAL)); assert.deepEqual(limpiar(JSON.parse(JSON.stringify(r))), r);
});
console.log(`\n${n} pasadas, 0 fallidas`);
