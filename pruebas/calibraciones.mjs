// pruebas/calibraciones.mjs — lo que se manda a la base al calibrar (public/cuenta/calibraciones.js), con node a secas.
// Lo que cuida: que sólo viajen números de afinación (nunca audio ni el user agent), que una clave inventada o un número absurdo no pase, que el aparato sea una clase gruesa,
// que lo que no cambió no se anote dos veces, y que la estadística junte bien a varias personas.
import assert from "node:assert/strict";
import fs from "node:fs";
import { aparatoDe, cuerpoCalibracion, cambio, estadistica, MAX_TECLAS } from "../public/cuenta/calibraciones.js";
let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };

t("el aparato es una clase gruesa, no el user agent", () => {
  assert.equal(aparatoDe("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Safari"), "ipad");
  assert.equal(aparatoDe("Mozilla/5.0 (Macintosh; Intel Mac OS X) Mobile/15E148"), "ipad");
  assert.equal(aparatoDe("Mozilla/5.0 (Linux; Android 14; SM-S911B) Mobile Safari"), "android-telefono");
  assert.equal(aparatoDe("Mozilla/5.0 (Linux; Android 14; Tab) Safari"), "android-tablet");
  assert.equal(aparatoDe("Mozilla/5.0 (Windows NT 10.0) Chrome"), "computadora");
  assert.equal(aparatoDe(""), "otro");
});
t("el cuerpo lleva sólo números de afinación y se limpia", () => {
  const b = cuerpoCalibracion({ reg: { "R5|abre": { midi: 60, cents: 31.27 }, "R5|cierra": { midi: 62, cents: 900 }, "X1|abre": { midi: 60, cents: 0 }, "R6|abre": { midi: 5, cents: 0 }, "L2|cierra": { midi: 50 } }, modo: "ajustar", audio: "AAAA", nombre: "Ana" }, "calibrar", "ipad", 7);
  assert.deepEqual(Object.keys(b).sort(), ["aparato", "en", "flojas", "modo", "n", "origen", "reg"]);
  assert.deepEqual(Object.keys(b.reg).sort(), ["L2|cierra", "R5|abre", "R5|cierra"]);
  assert.equal(b.reg["R5|abre"].cents, 31.3); assert.equal(b.reg["R5|cierra"].cents, 100); assert.equal(b.reg["L2|cierra"].cents, 0);
  assert.equal(b.n, 3); assert.equal(b.flojas, 2); assert.equal(b.en, 7);
});
t("un modo o un origen raros caen en lo seguro", () => {
  const b = cuerpoCalibracion({ reg: {}, modo: "x" }, "hackeo", null, 1);
  assert.equal(b.modo, "ignorar"); assert.equal(b.origen, "calibrar"); assert.equal(b.aparato, "otro");
  assert.deepEqual(cuerpoCalibracion(null, "borrar", "ipad", 1).reg, {});
});
t("nunca más teclas de las que las reglas aceptan", () => {
  const reg = Object.fromEntries(Array.from({ length: 500 }, (_, i) => ["R" + i + "|abre", { midi: 60, cents: 0 }]));
  assert.ok(Object.keys(cuerpoCalibracion({ reg }, "calibrar", "ipad", 1).reg).length <= MAX_TECLAS);
});
t("lo que no cambió no se anota", () => {
  const a = cuerpoCalibracion({ reg: { "R5|abre": { midi: 60, cents: 1 } }, modo: "ajustar" }, "modo", "ipad", 1);
  const b = cuerpoCalibracion({ reg: { "R5|abre": { midi: 60, cents: 1 } }, modo: "ajustar" }, "calibrar", "otro", 9);
  const c = cuerpoCalibracion({ reg: { "R5|abre": { midi: 60, cents: 1 } }, modo: "ignorar" }, "modo", "ipad", 1);
  assert.equal(cambio(a, b), false); assert.equal(cambio(a, c), true);
});
t("la estadística junta a varias personas, tecla por tecla", () => {
  const e = estadistica([{ reg: { "R5|abre": { midi: 60, cents: 10 } } }, { reg: { "R5|abre": { midi: 60, cents: 20 }, "R6|abre": { midi: 62, cents: -5 } } }, null, {}]);
  assert.equal(e.personas, 2); assert.equal(e.teclas, 3); assert.deepEqual(e.teclasDe[0], { k: "R5|abre", n: 2, medio: 15 });
});
t("las reglas aceptan exactamente lo que el cuerpo manda", () => {
  const r = fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  const campos = r.match(/hasOnly\(\["reg", "modo"[^\]]*\]/)[0];
  for (const k of Object.keys(cuerpoCalibracion({ reg: {} }, "calibrar", "ipad", 1))) assert.ok(campos.includes(`"${k}"`), k);
});
t("el módulo no importa nada de src/ ni toca audio", () => {
  const s = fs.readFileSync(new URL("../public/cuenta/calibraciones.js", import.meta.url), "utf8");
  assert.ok(!/^\s*import\b/m.test(s)); assert.ok(!/getUserMedia|AudioContext/.test(s));
});
console.log(`${ok} pasadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
