// compartida-1 (28-dic-2026): la cuenta que usan dos personas, y que en las demás no cambie nada. Sin navegador.
import assert from "node:assert/strict";
import * as C from "../src/shared/compartida.js";
let n = 0; const t = (q, f) => { f(); n++; console.log("ok · " + q); };
const dos = [{ id: "a", nombre: "Ana" }, { id: "b", nombre: "Beto" }], f = { rol: "alumno", prefs: { comparten: dos } };
t("una cuenta común no comparte nada", () => { for (const x of [null, {}, { rol: "alumno" }, { rol: "alumno", prefs: {} }, { rol: "alumno", prefs: { comparten: [dos[0]] } }, { rol: "alumno", prefs: { comparten: "a" } }, { ...f, rol: "docente" }, { ...f, rol: "admin" }]) assert.equal(C.personasDe(x), null); });
t("sin nadie elegido se lee y se guarda igual que siempre", () => { const d = { acordeon: { meta: 15 }, hechas: {} }, g = { acordeon: 1 }; assert.equal(C.leerDe(d, null, ""), d); assert.equal(C.guardarDe(g, null, ""), g); assert.equal(C.leerDe(d, dos, "a"), d); assert.equal(C.guardarDe(g, dos, "a"), g); assert.equal(C.sufijo(), ""); });
t("con el dato, las personas (sin repetidas ni vacías)", () => { assert.deepEqual(C.personasDe(f), dos); assert.deepEqual(C.personasDe({ ...f, prefs: { comparten: [...dos, dos[0], { id: "c", nombre: " " }, { id: "x.y", nombre: "z" }, null] } }), dos); });
t("la segunda tiene su propio acordeón", () => { const g = C.guardarDe({ acordeon: { meta: 20 }, hechas: 1 }, dos, "b"); assert.deepEqual(g, { hechas: 1, por: { b: { acordeon: { meta: 20 } } } });
  assert.deepEqual(C.leerDe({ acordeon: { meta: 15 }, ...g }, dos, "b").acordeon, { meta: 20 }); assert.equal(C.leerDe({ acordeon: { meta: 15 } }, dos, "b").acordeon, undefined); });
t("y los compases que le cuestan a ella", () => { const g = C.guardarDe({ cuestan: { x: 1 } }, dos, "b"); assert.deepEqual(g, { por: { b: { cuestan: { x: 1 } } } }); assert.deepEqual(C.leerDe({ cuestan: { z: 1 }, ...g }, dos, "b").cuestan, { x: 1 }); assert.deepEqual(C.guardarDe({ cuestan: { x: 1 } }, dos, "a"), { cuestan: { x: 1 } }); });
t("los días de cada una, con la forma de siempre", () => { const d = C.anotarDe("b", "2026-12-28", { min: { acordeon: 3 }, en: 1 }); d.por.b.dias["2026-12-01"] = { min: {} };
  assert.deepEqual(C.diasDe(d, "b", "2026-12-20"), [{ id: "2026-12-28", min: { acordeon: 3 }, en: 1 }]); assert.deepEqual(C.diasDe(d, "a"), []); });
t("en el aparato no se mezclan", () => { globalThis.window = { __COMPARTE: { personas: dos, quien: "b" } }; assert.equal(C.sufijo(), "_b"); window.__COMPARTE.quien = "a"; assert.equal(C.sufijo(), ""); });
console.log(n + " pasadas, 0 fallidas");
