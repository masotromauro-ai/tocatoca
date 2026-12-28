// compases-1 (28-dic-2026): elegir compases para repetir y deducir, después de una vuelta en Ritmo, cuáles costaron. Sin navegador.
import assert from "node:assert/strict";
import * as C from "../src/shared/bandoneon/compases.js";
import { ritmoInicial, ritmoToque, ritmoAvanza, tramo } from "../src/shared/bandoneon/cancion.js";
let n = 0; const t = (q, f) => { f(); n++; console.log("ok · " + q); };
// ocho compases de 4/4, una negra por tiempo; las notas alternan los dos fuelles por compás
const notas = Array.from({ length: 32 }, (_, i) => ({ t: i, d: 1, midi: 60 + (i % 7), id: "R" + i, oks: ["R" + i], fuelle: Math.floor(i / 4) % 2 ? "cierra" : "abre" }));
const prep = { titulo: "x", compas: [4, 4], tempo: 60, notas, fin: 32 };
const juega = (p, mal = {}) => { let st = ritmoInicial(p); p.notas.forEach((x, i) => { const q = mal[i]; if (q === "error") st = ritmoToque(p, st, "OTRO", x.t, 1000).st; if (q !== "pierde") st = ritmoToque(p, st, x.id, x.t + (q === "casi" ? 0.2 : 0), 1000).st; st = ritmoAvanza(p, st, x.t + 0.5, 1000).st; }); return st; };
const rangos = (p, mal) => C.dificiles(p, juega(p, mal)).tramos.map((x) => x.desde + "-" + x.hasta).join();
t("largo y número de compás (4/4, 3/4, 2/4, 6/8)", () => { assert.deepEqual([[4, 4], [3, 4], [2, 4], [6, 8], null].map(C.largoCompas), [4, 3, 2, 3, 4]); assert.equal(C.compasDe([2, 4], 3.5), 2); assert.equal(C.compasDe([4, 4], 4), 2); assert.equal(C.cuantosCompases({ compas: [4, 4], notas, izq: [{ t: 36 }] }), 10); });
t("un rango se endereza y se queda adentro", () => { assert.deepEqual(C.rangoValido({ desde: 9, hasta: 3 }, 8), { desde: 3, hasta: 8 }); assert.equal(C.rangoValido({ desde: "1", hasta: 2 }, 8), null); assert.equal(C.rangoValido(null, 8), null); });
t("el tramo elegido son justo esos compases", () => { const p = tramo(prep, C.parteDeCompases([4, 4], { desde: 3, hasta: 4 })); assert.equal(p.notas.length, 8); assert.equal(p.notas[0].id, "R8"); assert.equal(p.notas[0].t, 0); assert.equal(p.desde, 8); });
t("el mapa dice cómo va el fuelle en cada compás", () => { const m = C.mapaCompases(prep, 9); assert.equal(m.length, 9); assert.ok(m[0].abre && !m[0].cierra && m[1].cierra && !m[1].abre); assert.equal(m[8].notas, 0); });
t("una vuelta limpia no propone nada", () => { assert.equal(rangos(prep, {}), ""); assert.equal(C.dificiles(prep, juega(prep)).pasaje, null); });
t("un «casi» suelto tampoco", () => assert.equal(rangos(prep, { 9: "casi" }), ""));
t("tocar todo un poco tarde no marca ningún compás", () => assert.equal(rangos(prep, Object.fromEntries(notas.slice(0, 30).filter((_, i) => i % 4).map((x) => [x.t, "casi"]))), ""));
t("pero un solo compás a destiempo, sí", () => assert.equal(rangos(prep, { 16: "casi", 17: "casi", 18: "casi", 19: "casi" }), "5-5"));
t("una nota perdida propone su compás", () => assert.equal(rangos(prep, { 10: "pierde" }), "3-3"));
t("si falla la primera del compás, entra el anterior: lo difícil es llegar", () => assert.equal(rangos(prep, { 12: "pierde" }), "3-4"));
t("un botón equivocado cuenta donde se tocó", () => { const st = juega(prep, { 21: "error" }); assert.deepEqual(st.donde, [21]); assert.equal(st.errores, 1); assert.equal(rangos(prep, { 21: "error" }), "6-6"); });
t("primero el que más costó, y no más de dos tramos", () => assert.equal(rangos(prep, { 2: "pierde", 13: "pierde", 14: "pierde", 26: "pierde", 27: "pierde", 25: "pierde" }), "7-7,4-4"));
t("los vecinos se juntan, hasta cuatro compases", () => { const mal = Object.fromEntries([1, 5, 9, 13, 17, 21].map((i) => [i, "pierde"])); for (const x of C.dificiles(prep, juega(prep, mal)).tramos) assert.ok(x.hasta - x.desde < C.TRAMO_MAX); assert.equal(rangos(prep, mal).split(",")[0], "1-4"); });
t("el pasaje es de una nota a otra", () => { const p = C.dificiles(prep, juega(prep, { 3: "pierde", 10: "pierde", 5: "pierde" })).pasaje; assert.deepEqual([p.de, p.a, p.veces], [2, 3, 2]); });
t("practicando una parte, los compases son los de la canción entera", () => { const p = tramo(prep, { nombre: "B", desde: 16, hasta: Infinity }); assert.equal(rangos(p, { 6: "pierde" }), "6-6"); });
t("si no se tocó casi nada no se culpa a un compás", () => { const r = C.dificiles(prep, juega(prep, Object.fromEntries(notas.map((_, i) => [i, "pierde"])))); assert.ok(r.lento && !r.tramos.length); });
t("cuándo una vuelta es limpia", () => { assert.ok(C.vueltaLimpia("ritmo", { perdidas: 0, errores: 1 }) && !C.vueltaLimpia("ritmo", { perdidas: 1, errores: 0 }) && C.vueltaLimpia("espera", { errores: 0 }) && !C.vueltaLimpia("ver", {})); });
console.log(n + " pasadas, 0 fallidas");
