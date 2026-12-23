// pruebas/clases.mjs — las clases y sus tareas en la base (public/cuenta/clases-datos.js), con una base de mentira. `node pruebas/clases.mjs`
import assert from "node:assert/strict";
import fs from "node:fs";
import { crearApi, cuerpoClase, limpiarEjercicio, cuantasHechas, deAntes } from "../public/cuenta/clases-datos.js";
let bien = 0, mal = 0;
const t = async (n, f) => { try { await f(); bien++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n    " + e.message); } };

const BD = new Map(); let n = 0; const pedidos = [];
const F = {
  collection: (_d, c) => ({ c }), where: (campo, op, v) => ({ campo, op, v }), query: (c, w) => ({ ...c, w }),
  doc: (d, ...p) => (d && d.c ? { ruta: d.c + "/n" + ++n, id: "n" + n } : { ruta: p.join("/") }),
  getDocs: async (q) => { pedidos.push(q.w ? [q.w.campo, q.w.op, q.w.v].join(" ") : "todas"); return { docs: [...BD].filter(([k, v]) => k.startsWith(q.c + "/") && (!q.w || (q.w.op === "==" ? v[q.w.campo] === q.w.v : (v[q.w.campo] || []).includes(q.w.v)))).map(([k, v]) => ({ id: k.split("/")[1], data: () => v })) }; },
  getDoc: async (r) => ({ exists: () => BD.has(r.ruta), data: () => BD.get(r.ruta) }),
  setDoc: async (r, v, o) => { JSON.stringify(v, (k, x) => { if (x === undefined) throw new Error("undefined en " + k); return x; }); const a = BD.get(r.ruta) || {}; BD.set(r.ruta, o && o.merge ? { ...a, ...v, hechas: { ...a.hechas, ...v.hechas } } : v); },
  deleteDoc: async (r) => { BD.delete(r.ruta); },
};
let reloj = 100; const de = (id, rol, activo = true) => crearApi({ F, db: {} }, { id, rol, activo }, () => ++reloj);
const profe = de("p1", "docente"), otro = de("p2", "docente"), adm = de("adm", "admin"), ana = de("a1", "alumno"), beto = de("a2", "alumno"), baja = de("p9", "docente", false);
const EJ = { id: "e1", tipo: "escala", root: "C", escala: "mayor", mano: "der", dir: "sube", fuelle: "abre", inicio: -1, dedos: ["1"], ac: { root: "C" }, texto: "", indic: "", cancion: "", ruta: [{ b: "R10", d: "1" }] };
let id;

await t("un ejercicio se guarda sólo con lo suyo: sin campos de otros tipos ni huecos", () => {
  assert.deepEqual(Object.keys(limpiarEjercicio(EJ)).sort(), ["dedos", "dir", "escala", "fuelle", "id", "inicio", "mano", "root", "ruta", "tipo"]);
  assert.deepEqual(limpiarEjercicio({ id: 1, tipo: "texto", texto: "Con metrónomo", root: "C", indic: undefined }), { id: "1", tipo: "texto", texto: "Con metrónomo" });
});
await t("la clase guarda cada alumno una vez, un nombre siempre y cuándo se creó", () => {
  const c = cuerpoClase({ docente: "p1", nombre: "  ", alumnos: ["a1", "a1", "", null], creada: 5 }, 9);
  assert.deepEqual(c, { docente: "p1", nombre: "Clase", ejercicios: [], alumnos: ["a1"], creada: 5, editada: 9 });
});
await t("el profesor crea: queda a su nombre aunque se pida otra cosa", async () => {
  const r = profe.nueva({ nombre: "Clase 1", ejercicios: [EJ], alumnos: ["a1"], docente: "p2" }); await r.listo; id = r.clase.id;
  assert.equal(BD.get("clases/" + id).docente, "p1"); assert.equal(r.clase.nombre, "Clase 1");
});
await t("cada uno trae lo suyo, con la consulta que exigen las reglas", async () => {
  await otro.nueva({ nombre: "Otra", alumnos: ["a2"] }).listo; pedidos.length = 0;
  assert.deepEqual((await profe.delEquipo()).map((c) => c.nombre), ["Clase 1"]);
  assert.deepEqual((await adm.delEquipo()).map((c) => c.nombre), ["Otra", "Clase 1"], "la más nueva primero");
  assert.deepEqual((await ana.deAlumno("a1")).map((c) => c.nombre), ["Clase 1"]); assert.deepEqual((await beto.deAlumno("a2")).map((c) => c.nombre), ["Otra"]);
  assert.deepEqual(pedidos, ["docente == p1", "todas", "alumnos array-contains a1", "alumnos array-contains a2"]);
  assert.deepEqual(await ana.delEquipo(), []); assert.deepEqual(await baja.delEquipo(), []); assert.deepEqual(await adm.deAlumno(""), []); assert.equal(pedidos.length, 4);
});
await t("corrige y borra el dueño o el administrador, y el administrador no se queda con la clase", async () => {
  const c = { id, ...BD.get("clases/" + id) };
  await assert.rejects(() => otro.guardar(c), /otro profesor/); await assert.rejects(() => otro.borrar(c)); await assert.rejects(() => ana.guardar(c)); await assert.rejects(() => baja.borrar(c));
  assert.throws(() => ana.nueva({}), /profesor/); assert.throws(() => baja.nueva({}));
  await adm.guardar({ ...c, nombre: "Corregida" }); const d = BD.get("clases/" + id);
  assert.equal(d.nombre, "Corregida"); assert.equal(d.docente, "p1"); assert.equal(d.creada, c.creada); assert.ok(!("id" in d));
});
await t("lo hecho queda en la cuenta del alumno, sin pisar lo anterior, y el profesor lo cuenta", async () => {
  BD.set("progreso/a1", { hechas: { viejo: true }, acordeon: { meta: 10 } });
  await ana.marcar("e1", true); assert.deepEqual(BD.get("progreso/a1"), { hechas: { viejo: true, e1: true }, acordeon: { meta: 10 } });
  const c = BD.get("clases/" + id); assert.equal(cuantasHechas(c, await profe.hechas("a1")), 1);
  await ana.marcar("e1", false); assert.equal(cuantasHechas(c, await profe.hechas("a1")), 0); assert.deepEqual(await profe.hechas("nadie"), {}); assert.equal(cuantasHechas(c, undefined), 0);
});
await t("las clases que quedaron en un aparato se traen con sus ejercicios y reconocen a los alumnos por su nombre", () => {
  const org = { clases: [{ id: "x", nombre: "Clase 1", titulo: "Do mayor", ejercicios: [EJ] }, { id: "y", nombre: "Clase 2", titulo: "", ejercicios: [] }], asign: { "Ana ": ["x"], beto: ["x", "y"], nadie: ["y"] } };
  const l = deAntes(org, [{ id: "a1", nombre: "ana" }, { id: "a2", nombre: "Alberto", usuario: "Beto" }, { id: "a3" }]);
  assert.deepEqual(l.map((c) => [c.nombre, c.alumnos.join()]), [["Clase 1: Do mayor", "a1,a2"], ["Clase 2", "a2"]]); assert.equal(l[0].ejercicios.length, 1);
  assert.deepEqual(deAntes(null, []), []);
});
await t("clases.json y usuarios.json no vuelven: nada de src/ ni de public/ los pide ni los arma", () => {
  const malos = []; const mirar = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((x) => { const r = d + "/" + x.name; if (x.isDirectory()) return mirar(r);
    if (/\.(jsx?|html)$/.test(x.name) && /["'`/](clases|usuarios)\.json/.test(fs.readFileSync(r, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""))) malos.push(r); });
  mirar(new URL("../src", import.meta.url).pathname); mirar(new URL("../public", import.meta.url).pathname);
  assert.deepEqual(malos, []);
});
console.log(`\nclases: ${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
