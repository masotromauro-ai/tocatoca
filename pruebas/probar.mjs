// pruebas/probar.mjs — la ficha de un botón para «🔍 Probar botones» (shared/bandoneon/probar.js), con node a secas.
// Lo que cuida: que diga la nota y la octava reales de cada botón con cada fuelle (contra el teclado de verdad), que la altura sea la que SUENA (una octava sobre lo escrito) y que
// avise cuando un botón suena con una grabación que no es de su nota.
import assert from "node:assert/strict";
import { DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { infoBoton, tipoDeSonido, nombreNota, hzDe, TEXTO_SONIDO } from "../src/shared/bandoneon/probar.js";
let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };
const r01 = DEFS_R.find((b) => b.id === "R01"), l01 = DEFS_L.find((b) => b.id === "L01");

t("R01 abriendo: Si5, MIDI 83, suena una octava arriba (Si6, 1975,5 Hz)", () => {
  const i = infoBoton({ btn: r01, fuelle: "abre", oct: r01.oct_abre, sonido: "propia" });
  assert.equal(i.id, "R01"); assert.equal(i.mano, "derecha"); assert.equal(i.escrita, "Si5"); assert.equal(i.midi, 83); assert.equal(i.real, "Si6"); assert.ok(Math.abs(i.hz - 1975.5) < 0.2, String(i.hz));
});
t("un botón de la izquierda es de la mano izquierda, y dice qué sería con el otro fuelle", () => {
  const i = infoBoton({ btn: l01, fuelle: "cierra", oct: l01.oct_cierra, sonido: "altura" });
  assert.equal(i.mano, "izquierda"); assert.equal(i.otro.fuelle, "abre"); assert.ok(/^[A-Z][a-z]+#?$/.test(i.otro.nota), i.otro.nota);
});
t("todos los botones tienen ficha con los dos fuelles, con nota, octava y altura creíbles", () => {
  for (const b of [...DEFS_L, ...DEFS_R]) for (const f of ["abre", "cierra"]) {
    const i = infoBoton({ btn: b, fuelle: f, oct: f === "abre" ? b.oct_abre : b.oct_cierra, sonido: "propia" });
    assert.ok(i && i.midi >= 24 && i.midi <= 100 && i.hz > 30 && i.escrita === i.nota + (f === "abre" ? b.oct_abre : b.oct_cierra), b.id + " " + f);
  }
});
t("un botón sin nota para ese fuelle no inventa nada", () => { assert.equal(infoBoton({ btn: { id: "R99", abre: "", cierra: "DO" }, fuelle: "abre", oct: 4, sonido: "propia" }), null); });
t("cómo suena: su grabación, la de otra nota (para revisar), la más cercana, o el sintetizador", () => {
  assert.equal(tipoDeSonido({ propia: true, vale: true, porAltura: true }), "propia");
  assert.equal(tipoDeSonido({ propia: true, vale: false, porAltura: true }), "propia-no-coincide");
  assert.equal(tipoDeSonido({ propia: false, vale: false, porAltura: true }), "altura");
  assert.equal(tipoDeSonido({ propia: false, vale: false, porAltura: false }), "sintetizador");
  assert.equal(tipoDeSonido({ propia: true, vale: false, porAltura: false }), "sintetizador");
  for (const k of ["propia", "propia-no-coincide", "altura", "sintetizador"]) assert.ok(TEXTO_SONIDO[k]);
});
t("nombreNota y hzDe: La4 = 440 Hz, Do4 = MIDI 60", () => { assert.equal(nombreNota(69), "La4"); assert.equal(nombreNota(60), "Do4"); assert.equal(hzDe(69), 440); });
console.log(`${ok} pasadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
