// pruebas/inclinado.mjs — la cuenta de «Dos manos en tablet» (inclinado-1): que los teclados giren enteros sin cambiar las relaciones entre sus teclas, que encastren sin pisarse, que entren en la
// pantalla, que un dedo vaya a la tecla que corresponde y que las barras vengan del costado de cada mano.   node pruebas/inclinado.mjs
import assert from "node:assert/strict";
import { ALCANCE, ALTAS, EN_V, enV, RINCON, encastrar, INC_INICIAL, pista, teclaEn } from "../src/features/bandoneon/inclinadoGeometria.js";
import { conMedidas } from "../src/features/bandoneon/ejecucionGeometria.js";
import { REAL } from "../src/features/bandoneon/disposicionReal.js";
import { puedeVerTab, HABILITABLES, salaDe } from "../src/shared/roles.js";

let n = 0; const caso = (t, f) => { f(); n++; console.log("✓ " + t); };
const mano = (m) => conMedidas(Object.keys(REAL[m]).map((id) => ({ id, x: 0, y: 0 })), m), izq = mano("izq"), der = mano("der");
const TABLETS = [[1024, 768], [1080, 810], [1180, 820], [1280, 800], [1366, 1024], [768, 1024]], GRADOS = [0, 15, 25, 40, 60], altas = Object.keys(ALTAS);
const todas = (f) => { for (const [W, H] of TABLETS) for (const g of GRADOS) for (const a of altas) f(encastrar(izq, der, g, W, H, a), W, H, g, a); };
const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

caso("las relaciones entre las teclas de cada mano son las reales: todas las distancias, en la misma proporción", () => todas((e) => {
  for (const m of ["izq", "der"]) { const ids = Object.keys(REAL[m]); for (const a of ids) for (const b of ids) { const r = Math.hypot(REAL[m][a][0] - REAL[m][b][0], REAL[m][a][1] - REAL[m][b][1]); assert.ok(Math.abs(d(e.teclas.get(a), e.teclas.get(b)) - r * e.k) < 1e-6); } }
}));
caso("cada teclado gira para su lado: el izquierdo en el sentido del reloj y el derecho al revés, sin espejarse", () => {
  const e = encastrar(izq, der, 25, 1080, 810), ang = (a, b, m) => { const p = e.teclas.get(a), q = e.teclas.get(b), R = REAL[m]; const x = Math.atan2(q.y - p.y, q.x - p.x) - Math.atan2(R[b][1] - R[a][1], R[b][0] - R[a][0]); return Math.round((x * 180) / Math.PI); };
  assert.equal(ang("L26", "L33", "izq"), 25); assert.equal(ang("L02", "L15", "izq"), 25); assert.equal(ang("R31", "R38", "der"), -25);
});
caso("ninguna tecla de una mano queda más cerca de la otra mano que de sus vecinas", () => todas((e) => {
  const v = [...e.teclas.values()], L = v.filter((t) => t.mano === "izq"), R = v.filter((t) => t.mano === "der"); assert.equal(v.length, 71);
  assert.ok(Math.min(...L.flatMap((p) => R.map((q) => d(p, q)))) >= e.sep * 1.099);
}));
caso("entra todo en la pantalla, en cualquier tablet, inclinación y posición", () => todas((e, W, H) => e.teclas.forEach((t) => assert.ok(t.x > e.sep / 2 && t.x < W - e.sep / 2 && t.y > e.sep / 2 && t.y < H - e.sep / 2))));
caso("con la inclinación de entrada, encastrar con una mano más arriba da teclas más grandes que parejas: un 15 % o más en un iPad (4:3) y al menos un 5 % en una tablet ancha", () => { for (const [W, H] of TABLETS) { const s = (a) => encastrar(izq, der, INC_INICIAL, W, H, a).sep; assert.ok(s("der") > s("igual") * (W / H < 1.4 ? 1.15 : 1.05), `${W}×${H}`); } });
caso("el dedo va a la tecla más cercana; lejos de todas, a ninguna", () => {
  const e = encastrar(izq, der, 25, 1080, 810);
  e.teclas.forEach((t, id) => { for (let g = 0; g < 360; g += 30) assert.equal(teclaEn(e, t.x + Math.cos(g) * e.sep * 0.48, t.y + Math.sin(g) * e.sep * 0.48), id); });
  assert.equal(teclaEn(e, 1075, 805), null); const f = e.teclas.get("L26"); assert.equal(teclaEn(e, f.x - e.sep * (ALCANCE + 0.05), f.y), null);
});
caso("en el medio de dos teclas gana la que se pide, pero nunca si el dedo está claramente en la otra", () => {
  const e = encastrar(izq, der, 25, 1080, 810), a = e.teclas.get("R25"), b = e.teclas.get("R26"), en = (f) => [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f];
  assert.equal(teclaEn(e, ...en(0.47)), "R25"); assert.equal(teclaEn(e, ...en(0.47), new Set(["R26"])), "R26"); assert.equal(teclaEn(e, ...en(0.35), new Set(["R26"])), "R25");
});
caso("las barras de la izquierda entran por la izquierda y las de la derecha por la derecha, con lugar para verse venir", () => todas((e, W, H, g) => {
  assert.ok(e.rumbo.izq.x > 0 && e.rumbo.der.x < 0 && e.rumbo.izq.y >= 0); assert.ok(Math.abs((Math.atan2(e.rumbo.izq.y, e.rumbo.izq.x) * 180) / Math.PI - g) < 1e-9);
  e.teclas.forEach((t) => { const r = e.rumbo[t.mano], p = pista(t, r, W), x = t.x - r.x * p, y = t.y - r.y * p; assert.ok(p > e.sep * 0.8); assert.ok(Math.abs(y) < 1e-6 || Math.abs(t.mano === "izq" ? x : x - W) < 1e-6); });
}));
caso("en V: entra en cualquier tablet sin pisarse ni tapar el rincón de los mandos, con las dos manos al mismo tamaño y las distancias reales, y el dedo va a la más cercana", () => { for (const [W, H] of TABLETS) {
  const e = enV(izq, der, W, H), v = [...e.teclas.values()], L = v.filter((t) => t.mano === "izq"), R = v.filter((t) => t.mano === "der"); assert.equal(v.length, 71);
  v.forEach((t) => { assert.ok(t.x > e.sep / 2 && t.x < W - e.sep / 2 && t.y > e.sep / 2 && t.y < H - e.sep / 2); assert.ok(t.x + e.sep * 0.35 < W - RINCON.w || t.y + e.sep * 0.35 < H - RINCON.h); });
  assert.ok(Math.min(...L.flatMap((p) => R.map((q) => d(p, q)))) >= e.sep * 1.099);
  for (const m of ["izq", "der"]) { const ids = Object.keys(REAL[m]); for (const a of ids) for (const b of ids) assert.ok(Math.abs(d(e.teclas.get(a), e.teclas.get(b)) - Math.hypot(REAL[m][a][0] - REAL[m][b][0], REAL[m][a][1] - REAL[m][b][1]) * e.k) < 1e-6); }
  const g = (a, b, m) => { const p = e.teclas.get(a), q = e.teclas.get(b), r = REAL[m]; return ((Math.atan2(q.y - p.y, q.x - p.x) - Math.atan2(r[b][1] - r[a][1], r[b][0] - r[a][0])) * 180) / Math.PI; };
  assert.ok(Math.abs(g("L26", "L33", "izq") - EN_V.izq) < 1e-6 && Math.abs(g("R31", "R38", "der") + EN_V.der) < 1e-6);
  e.teclas.forEach((t, id) => { for (let a = 0; a < 6.2; a += 0.5) assert.equal(teclaEn(e, t.x + Math.cos(a) * e.sep * 0.48, t.y + Math.sin(a) * e.sep * 0.48), id); assert.ok(pista(t, e.rumbo[t.mano], W) > e.sep * 0.6); });
} });
caso("en V las teclas quedan más grandes que encastradas en todas las tablets acostadas, y nunca más grandes que las reales de un iPad", () => { for (const [W, H] of TABLETS.filter(([w, h]) => w > h)) { const e = enV(izq, der, W, H); assert.ok(e.sep > encastrar(izq, der, INC_INICIAL, W, H, "der").sep * 1.05, `${W}×${H}`); assert.ok(e.k <= 5.3); } });
caso("es una propuesta en prueba: la abre sólo el administrador y no se puede habilitar", () => {
  assert.ok(puedeVerTab("admin", "inclinado") && !puedeVerTab("profesor", "inclinado") && !puedeVerTab("alumno", "inclinado", { extras: ["inclinado"] }));
  assert.ok(!HABILITABLES.includes("inclinado")); assert.equal(salaDe("inclinado"), "practicar");
});
console.log(`\n${n} casos bien`);
