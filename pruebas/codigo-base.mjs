// pruebas/codigo-base.mjs — el código que se entrega desde la base (public/cuenta/codigo-base.js), con una base de mentira y sin navegador.   node pruebas/codigo-base.mjs
import assert from "node:assert/strict";
import { traer, huella, claveDe, olvidar } from "../public/cuenta/codigo-base.js";
let n = 0; const caso = async (t, f) => { try { await f(); n++; } catch (e) { console.log("✖ " + t + "\n   " + e.message); process.exitCode = 1; } };
const caja = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };
const base = async (js, v = "luz-1") => { const d = { "codigo/luz": { v, sha: await huella(js) }, [`codigo/luz/partes/${v}`]: { js } }, pedidos = [];
  return { d, pedidos, leer: async (r) => { pedidos.push(r); return d[r] || null; } }; };
const no = (code) => async () => { throw Object.assign(new Error(code), { code }); };
const falla = (p, code) => assert.rejects(p, (e) => e.code === code);
const ped = (b, guarda, mas = {}) => ({ id: "luz", uid: "ana", leer: b.leer, guarda, ...mas });

await caso("la primera vez baja de la base y lo guarda", async () => { const b = await base("uno"), g = caja(), r = await traer(ped(b, g)); assert.deepEqual([r.js, r.de, b.pedidos.length], ["uno", "base", 2]); assert.ok(g.getItem(claveDe("luz"))); });
await caso("la segunda sólo pregunta la versión", async () => { const b = await base("uno"), g = caja(); await traer(ped(b, g)); b.pedidos.length = 0; const r = await traer(ped(b, g)); assert.deepEqual([r.de, r.red, b.pedidos], ["aparato", true, ["codigo/luz"]]); });
await caso("con una versión nueva, baja la nueva", async () => { const g = caja(); await traer(ped(await base("uno"), g)); const r = await traer(ped(await base("dos", "luz-2"), g)); assert.deepEqual([r.js, r.de], ["dos", "base"]); });
await caso("sin conexión corre la copia", async () => { const g = caja(); await traer(ped(await base("uno"), g)); const r = await traer(ped({ leer: no("unavailable") }, g)); assert.deepEqual([r.js, r.red], ["uno", false]); });
await caso("sin conexión y sin copia, lo dice", () => falla(traer(ped({ leer: no("unavailable") }, caja())), "sin-red"));
await caso("si la base dice que no, borra lo guardado", async () => { const g = caja(); await traer(ped(await base("uno"), g)); await falla(traer(ped({ leer: no("permission-denied") }, g)), "no-autorizado"); assert.equal(g.m.size, 0); });
await caso("la copia de otra persona no se usa", async () => { const g = caja(); await traer(ped(await base("uno"), g)); await falla(traer(ped({ leer: no("unavailable") }, g, { uid: "beto" })), "sin-red"); assert.equal(g.m.size, 0); });
await caso("algo que llegó cortado no se corre ni se guarda", async () => { const b = await base("uno"), g = caja(); b.d["codigo/luz/partes/luz-1"].js = "un"; await falla(traer(ped(b, g)), "incompleto"); assert.equal(g.m.size, 0); });
await caso("una copia dañada en el aparato se vuelve a bajar", async () => { const b = await base("uno"), g = caja(); await traer(ped(b, g)); const c = JSON.parse(g.getItem(claveDe("luz"))); g.setItem(claveDe("luz"), JSON.stringify({ ...c, js: "otro" })); assert.equal((await traer(ped(b, g))).js, "uno"); });
await caso("sin lugar en el aparato anda igual", async () => { const g = { ...caja(), setItem() { throw new Error("lleno"); } }; assert.equal((await traer(ped(await base("uno"), g))).js, "uno"); });
await caso("al salir se saca", async () => { const g = caja(); await traer(ped(await base("uno"), g)); olvidar("luz", g); assert.equal(g.m.size, 0); });
console.log(`${n} pasadas`);
