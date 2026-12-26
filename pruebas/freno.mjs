// pruebas/freno.mjs — el freno (herramientas/freno.mjs) y las explicaciones de cada sección (shared/explicaciones.js), 26-dic-2026.  node pruebas/freno.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BANCOS, archivosJs, frenar, tareas } from "../herramientas/freno.mjs";
import { EXPLICACIONES } from "../src/shared/explicaciones.js";
import { GRUPOS } from "../src/shared/catalogo.js";
import { ACCESOS_ALUMNO, ACCESOS_EQUIPO } from "../src/shared/roles.js";
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let bien = 0, mal = 0;
const t = async (n, f) => { try { await f(); bien++; } catch (e) { mal++; console.log("✖ " + n + "\n  " + e.message); } };

await t("compilar pasa por el freno: sin eso Vercel publica cualquier cosa", () => assert.match(JSON.parse(fs.readFileSync(path.join(raiz, "package.json"), "utf8")).scripts.build, /^node herramientas\/freno\.mjs && vite build$/));
await t("cada banco del freno existe y no abre un navegador (en Vercel no hay)", () => { for (const b of BANCOS) assert.ok(!/playwright/.test(fs.readFileSync(path.join(raiz, "pruebas", b + ".mjs"), "utf8")), b); });
await t("revisa las pantallas y todo public/", () => { const l = tareas(raiz); assert.ok(l.some((x) => /pantallas/.test(x.args[0]))); assert.equal(l.filter((x) => x.args[0] === "--check").length, archivosJs(path.join(raiz, "public")).length); });
await t("un archivo roto o un banco que falla frenan; uno sano, no", async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "freno-")), f = (n, x) => { fs.writeFileSync(path.join(d, n), x); return path.join(d, n); };
  const r = await frenar([{ nombre: "sano", args: ["--check", f("a.mjs", "export const a = 1;")] }, { nombre: "roto", args: ["--check", f("b.mjs", "export const a = {;")] }, { nombre: "banco", args: [f("c.mjs", "console.log('✖ algo'); process.exit(1)")] }], d);
  assert.deepEqual(r.map((x) => x.nombre).sort(), ["banco", "roto"]); assert.match(r.find((x) => x.nombre === "banco").texto, /algo/);
});
await t("cada botón que abre una sección tiene su explicación", () => {
  const puertas = [...fs.readFileSync(path.join(raiz, "src/features/administracion/AdministracionTab.jsx"), "utf8").matchAll(/\{ id: "(\w+)", icono/g)].map((m) => m[1]);
  assert.equal(puertas.length, 7);
  for (const id of ["explorar", ...GRUPOS.flatMap((g) => g.tabs), ...ACCESOS_ALUMNO, ...ACCESOS_EQUIPO, ...puertas]) assert.ok(EXPLICACIONES[id], id);
});
await t("son cortas: qué es y cómo se empieza", () => { for (const [id, x] of Object.entries(EXPLICACIONES)) for (const k of ["que", "como"]) assert.ok(x[k] && x[k].length <= 125 && /\.$/.test(x[k]), `${id}.${k}: ${(x[k] || "").length}`); });
console.log(`${bien} pasadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
