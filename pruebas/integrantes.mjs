// integrantes-1 (28-dic-2026): la cuenta y sus integrantes (public/cuenta/integrantes.js), con una base de mentira. Sin navegador.
import assert from "node:assert/strict";
import * as I from "../public/cuenta/integrantes.js";
import { sufijo } from "../src/shared/integrante.js";
let bien = 0, mal = 0;
const t = async (n, f) => { try { await f(); bien++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n    " + e.message); } };
const C = { id: "c1", nombre: "Ana", rol: "alumno", activo: true }, m = (n, nombre, x = {}) => ({ id: "c1~" + n, nombre, rol: "alumno", activo: true, cuenta: "c1", nivel: "inicial", ...x });

await t("una cuenta de una sola persona es un grupo de uno: ella misma", () => assert.deepEqual(I.grupoDe(C, []), [C]));
await t("el primero es la cuenta, y quien se fue no está", () => assert.deepEqual(I.grupoDe(C, [m(3, "Caro"), m(2, "Beto", { fuera: true })]).map((p) => p.nombre), ["Ana", "Caro"]));
await t("sumar crea un alumno completo, sin mail ni profesor", () => assert.deepEqual(I.alta(C, [], "  Beto ", "avanzado", 7), { id: "c1~2", ficha: { nombre: "Beto", rol: "alumno", activo: true, cuenta: "c1", nivel: "avanzado", creado: 7 } }));
await t("no entran nombres vacíos ni repetidos", () => { assert.equal(I.alta(C, [], " ", "inicial", 1).error, "vacio"); assert.equal(I.alta(C, [], "ANA", "inicial", 1).error, "repetido"); });
await t("hasta cinco", () => assert.equal(I.alta(C, [2, 3, 4, 5].map((n) => m(n, "P" + n)), "Otra", "inicial", 1).error, "lleno"));
await t("el lugar de quien se fue no lo ocupa otra persona", () => assert.equal(I.alta(C, [m(2, "Beto", { fuera: true })], "Dani", "inicial", 1).id, "c1~3"));
await t("si vuelve con su nombre, vuelve a su lugar", () => assert.deepEqual(I.alta(C, [m(2, "Beto", { fuera: true })], "beto", "avanzado", 1), { id: "c1~2", vuelve: true }));
await t("sin profesor se elige el nivel; con profesor, no", () => { assert.ok(I.eligeNivel(m(2, "B"))); assert.ok(!I.eligeNivel(m(2, "B", { docente: "p" }))); });
await t("el equipo ve a cada uno con quién comparte la cuenta; los demás alumnos quedan igual", () => {
  const solo = { id: "x", nombre: "Eva", rol: "alumno", activo: true }, l = I.conCuentas([solo, C, m(2, "Beto", { docente: "p2" }), m(3, "Caro", { fuera: true })]);
  assert.equal(l[0], solo); assert.deepEqual(l[1].con, ["Beto"]); assert.deepEqual(l[2].con, ["Ana"]); assert.equal(l[2].cuentaNombre, "Ana"); assert.equal(l[2].docente, "p2"); assert.equal(l.length, 3);
});
await t("si se suspende la cuenta, no queda activo ninguno de sus integrantes", () => assert.equal(I.conCuentas([{ ...C, activo: false }, m(2, "Beto")])[1].activo, false));
await t("en la base: sumar, volver, renombrar, sacar y el nivel escriben una sola vez y sólo lo suyo", async () => {
  const hecho = [], F = { doc: (_d, ...p) => p.join("/"), setDoc: async (r, v) => hecho.push(["crea", r, v.nombre]), updateDoc: async (r, v) => hecho.push([r, v]) }, a = I.crearApi({ F, db: {} }, () => 9);
  assert.equal(await a.sumar(C, [], "Beto", "inicial"), ""); assert.equal(await a.sumar(C, [m(2, "Beto", { fuera: true })], "Beto", "inicial"), "");
  assert.equal(await a.renombrar(C, [m(2, "Beto")], "c1~2", "Ana"), "repetido"); await a.renombrar(C, [m(2, "Beto")], "c1~2", "Betina"); await a.sacar(C, "c1"); await a.sacar(C, "c1~2"); await a.nivel("c1", "avanzado");
  assert.deepEqual(hecho, [["crea", "usuarios/c1~2", "Beto"], ["usuarios/c1~2", { fuera: false }], ["usuarios/c1~2", { nombre: "Betina" }], ["usuarios/c1~2", { fuera: true }], ["usuarios/c1", { nivel: "avanzado", nivelEn: 9 }]]);
});
await t("lo del teléfono: la primera persona sigue con lo de siempre y las demás, aparte", () => {
  globalThis.window = {}; assert.equal(sufijo(), ""); window.__INTEGRANTE = { id: "c1", lugar: "" }; assert.equal(sufijo(), ""); window.__INTEGRANTE = { id: "c1~2", lugar: "2" }; assert.equal(sufijo(), "_2"); delete globalThis.window;
});
console.log(`${bien} pasadas, ${mal} fallidas`);
process.exit(mal ? 1 : 0);
