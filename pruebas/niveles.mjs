// pruebas/niveles.mjs — los niveles de los alumnos y el límite de cada profesor (niveles-1, 10-dic-2026), con node a secas. Lo que cuida: que las tres capas
// SUMEN (básico + paquete del nivel + lo propio), que un alumno sin nivel siga como antes, que el paquete que guardó el administrador mande sobre el de base,
// que las series de la Práctica guiada se filtren por id o por grupo (y las de las tareas pasen siempre), y que el profesor sólo dé directo lo de su límite.
import assert from "node:assert/strict";
import fs from "node:fs";
import * as N from "../public/cuenta/niveles.js";
import * as H from "../public/cuenta/habilitaciones.js";
import { catalogo } from "../src/shared/bandoneon/guiada-series.js";
let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓", n); } catch (e) { mal++; console.log("  ✖", n, "—", e.message); } };

t("tres niveles: Principiante, Intermedio, Avanzado", () => { assert.deepEqual(N.NIVELES.map((n) => n.etiqueta), ["Principiante", "Intermedio", "Avanzado"]); assert.ok(N.nivelValido("intermedio") && !N.nivelValido("experto")); });
t("sin nivel: sólo lo suyo (las cuentas de antes no cambian) y todas las series", () => {
  assert.deepEqual(N.extrasDe("", ["teoria"], null), ["teoria"]); assert.deepEqual(N.extrasDe(undefined, [], null), []); assert.equal(N.seriesDe("", null), null);
});
t("con nivel: el paquete + lo suyo, sin repetir y en el orden del catálogo", () => {
  const cfg = { intermedio: { extras: ["codigo", "teoria", "entrenador:notas"], series: [] } };
  assert.deepEqual(N.extrasDe("intermedio", ["acordeon", "teoria"], cfg), H.limpiar(["teoria", "codigo", "entrenador:notas", "acordeon"]));
});
t("niveles-2: de base ningún nivel trae herramientas en desarrollo (sólo cambian los ejercicios), y un «escuela» viejo no pasa", () => {
  for (const n of N.IDS_NIVEL) assert.deepEqual(N.extrasDe(n, [], null), [], n);
  assert.deepEqual(N.extrasDe("avanzado", ["escuela", "teoria"], null), ["teoria"]);
  assert.ok(N.PAQUETES_BASE.inicial.series.length && N.PAQUETES_BASE.intermedio.series.length && !N.PAQUETES_BASE.avanzado.series.length);
});
t("lo que guardó el administrador manda sobre el paquete de base; un nivel que no guardó sigue con el de base", () => {
  const cfg = { inicial: { extras: ["teoria", "inventado"], series: ["g:escalas"] } };
  assert.deepEqual(N.extrasDe("inicial", [], cfg), ["teoria"]);
  assert.deepEqual(N.seriesDe("inicial", cfg), ["g:escalas"]);
  assert.deepEqual(N.paquetes(cfg).avanzado.series, []);
});
t("las series: por id, por grupo («g:lineas») y las de las tareas siempre; lista vacía = todas", () => {
  const cat = catalogo([{ id: "tarea-x", grupo: "tareas" }]);
  const ids = new Set(cat.map((s) => s.id));
  for (const n of N.IDS_NIVEL) for (const e of N.PAQUETES_BASE[n].series) assert.ok(e.startsWith("g:") ? N.GRUPOS_GUIADA.some(([g]) => "g:" + g === e) : ids.has(e), "serie desconocida en el paquete de base: " + e);
  const ini = N.seriesDe("inicial", null), vale = cat.filter((s) => N.serieVale(ini, s)).map((s) => s.id);
  assert.ok(vale.includes("esc-mayor") && vale.some((x) => x.startsWith("lin-")) && vale.includes("tarea-x") && !vale.includes("acor-M"), vale.join());
  assert.equal(cat.filter((s) => N.serieVale(N.seriesDe("avanzado", null), s)).length, cat.length);
  for (const [g] of N.GRUPOS_GUIADA) assert.ok(cat.some((s) => s.grupo === g), "grupo sin series: " + g);
});
t("el documento config/niveles: sólo lo conocido, con quién y cuándo", () => {
  const d = N.docNiveles({ inicial: { extras: ["teoria", "x"], series: ["esc-mayor", "<script>"] } }, { id: "adm" }, 5);
  assert.deepEqual(Object.keys(d).sort(), ["avanzado", "en", "inicial", "intermedio", "por"]);
  assert.deepEqual(d.inicial, { extras: ["teoria"], series: ["esc-mayor"] }); assert.deepEqual(d.avanzado, { extras: [], series: [] });
});
t("el límite del profesor: sin documento no hay límite; dentro de él habilita directo", () => {
  assert.equal(N.limiteDe(null), null); assert.deepEqual(N.limiteDe({ extras: ["teoria"] }), ["teoria"]);
  assert.ok(N.dentroDelLimite(null, [], ["acordeon"]));
  assert.ok(N.dentroDelLimite(["teoria", "codigo"], [], ["teoria"]));
  assert.ok(!N.dentroDelLimite(["teoria"], [], ["teoria", "acordeon"]));
  assert.ok(N.dentroDelLimite(["teoria"], ["acordeon"], ["teoria", "acordeon"]), "lo que el alumno ya tenía (lo dio el administrador) no lo frena");
  assert.ok(N.dentroDelLimite(["entrenador"], [], ["entrenador:notas"]), "el Entrenador entero incluye sus modos");
  assert.ok(!N.dentroDelLimite(["entrenador:notas"], [], ["entrenador"]));
});
t("las reglas aceptan `nivel` en la ficha y el límite del profesor, con los mismos ids", () => {
  const r = fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(r, /function nivelOk/); for (const n of N.IDS_NIVEL) assert.ok(r.includes(`"${n}"`), n);
  assert.match(r, /dentroDelProfesor/);
});
console.log(`\n  ${ok} pasan, ${mal} fallan`);
process.exit(mal ? 1 : 0);
