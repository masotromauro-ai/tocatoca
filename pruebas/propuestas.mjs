// pruebas/propuestas.mjs — qué conviene proponerle a cada alumno («Mis alumnos» → Propuestas; src/shared/propuestas.js). Sin navegador.
// Antes era pruebas/clase.mjs y probaba también la clase que iba a la escuela de los chicos (Roli): se sacó de BandoMaps el 11-dic-2026.
import fs from "node:fs";
import assert from "node:assert/strict";
let ok = 0, mal = 0;
const t = async (n, f) => { try { await f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✖ " + n + " — " + e.message); } };
const P = await import("../src/shared/propuestas.js");
await t("propuestas: sin práctica, empezar (por el Acordeón si lo tiene habilitado)", () => {
  const p = P.propuestas({ r: { ult: null }, hoy: "2026-12-08", extras: ["acordeon"] });
  assert.equal(p[0].id, "empezar"); assert.match(p[0].detalle, /Acordeón/); assert.ok(p.some((x) => x.id === "acordeon"));
});
await t("propuestas: el «para hoy» del Acordeón, las notas flojas primero y los ejercicios con más errores por su nombre", () => {
  const r = { ult: "2026-12-08", sinEntrar: 0, porHerr: [{ id: "guiada", min: 12 }], flojas: [{ nota: 2, a: 3, f: 4, prec: 0.43 }], ejercicios: [{ id: "acordeon-x-no-existe", a: 1, f: 3 }, { id: "g-serie-1", a: 0, f: 2 }] };
  const p = P.propuestas({ r, acordeon: { meta: 15, hechos: {} }, docs: [], hoy: "2026-12-08", extras: ["acordeon", "bandoneon", "escuela"] });   // un «escuela» viejo en la base ya no propone nada
  assert.equal(p[0].id, "notas"); assert.match(p[0].texto, /Re/);
  assert.match(p.find((x) => x.id === "acordeon").texto, /para hoy: «/);
  assert.match(p.find((x) => x.id === "bandoneon").texto, /12 min/);
  assert.match(p.find((x) => x.id === "errores").texto, /g serie 1/);
  assert.ok(!p.some((x) => x.id === "escuela"));
});
await t("propuestas: quien no practica hace días va arriba", () => assert.equal(P.propuestas({ r: { ult: "2026-12-01", sinEntrar: 7, porHerr: [], flojas: [], ejercicios: [] }, hoy: "2026-12-08" })[0].id, "volver"));
await t("BandoMaps no se conecta con la escuela (Roli): ni su contrato, ni su pestaña, ni la clase en curso", () => {
  const todo = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? todo(d + "/" + e.name) : /\.(jsx?|html)$/.test(e.name) ? [d + "/" + e.name] : []);
  for (const f of [...todo("src"), ...todo("public/cuenta"), "public/registro.html", "public/usuarios.html"]) {
    if (f === "src/index.html") continue;   // la app vieja de un solo archivo, que ya no se sirve
    const x = fs.readFileSync(f, "utf8");
    assert.ok(!/\broli\b|conector-1|__CLASE|features\/escuela|shared\/clase/i.test(x), f + " todavía nombra la escuela");
  }
  assert.ok(!fs.existsSync("src/features/escuela") && !fs.existsSync("public/cuenta/escuela.js") && !fs.existsSync("src/shared/clase.js"));
});
console.log(`\n${ok} pasadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
