// pruebas/niveles.mjs — los niveles de los alumnos y el límite de cada profesor (niveles-1, 10-dic-2026), con node a secas. Lo que cuida: que las tres capas
// SUMEN (básico + paquete del nivel + lo propio), que un alumno sin nivel cuente como Principiante, que el ajuste de cada alumno agregue y quite, que el paquete que guardó el administrador mande sobre el de base,
// que las series de la Práctica guiada se filtren por id o por grupo (y las de las tareas pasen siempre), y que el profesor sólo dé directo lo de su límite.
import assert from "node:assert/strict";
import fs from "node:fs";
import * as N from "../public/cuenta/niveles.js";
import * as H from "../public/cuenta/habilitaciones.js";
import { catalogo } from "../src/shared/bandoneon/guiada-series.js";
let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓", n); } catch (e) { mal++; console.log("  ✖", n, "—", e.message); } };

t("tres niveles: Principiante, Intermedio, Avanzado", () => { assert.deepEqual(N.NIVELES.map((n) => n.etiqueta), ["Principiante", "Intermedio", "Avanzado"]); assert.ok(N.nivelValido("intermedio") && !N.nivelValido("experto")); });
t("simple-1: sin nivel cuenta como Principiante (todos arrancan simples): lo suyo y la serie de Principiante", () => {
  assert.deepEqual(N.extrasDe("", ["teoria"], null), ["teoria"]); assert.deepEqual(N.extrasDe(undefined, [], null), []);
  assert.deepEqual(N.seriesDe("", null), N.seriesDe("inicial", null)); assert.ok(N.seriesDe("", null).length > 0); assert.equal(N.nivelEfectivo("raro"), "inicial");
});
t("simple-1: el ajuste de un alumno AGREGA ejercicios y QUITA lo que trae su nivel (el ajuste manda sobre el paquete)", () => {
  const cat = catalogo(), vale = (l) => cat.filter((s) => N.serieVale(l, s)).map((s) => s.id);
  const base = vale(N.seriesDe("inicial", null));
  const mas = vale(N.seriesDe("inicial", null, ["acor-M"], []));
  assert.ok(!base.includes("acor-M") && mas.includes("acor-M") && mas.length === base.length + 1);
  const menos = vale(N.seriesDe("inicial", null, [], ["esc-mayor", "g:lineas"]));
  assert.ok(base.includes("esc-mayor") && !menos.includes("esc-mayor") && !menos.some((x) => x.startsWith("lin-")) && menos.includes("esc-crom"));
  const todasMenos = vale(N.seriesDe("avanzado", null, [], ["g:arpegios"]));
  assert.ok(todasMenos.length === cat.filter((s) => !["arpegios", ...N.OPTATIVOS].includes(s.grupo)).length, "quitarle algo a quien ve todo");
  assert.ok(N.serieVale(N.seriesDe("inicial", null, [], ["g:escalas"]), { id: "tarea-x", grupo: "tareas" }), "las tareas siempre pasan");
});
t("simple-1: de lo que tiene que ver a lo que se guarda (ida y vuelta), sin repetir lo que ya trae el nivel", () => {
  const cat = catalogo().filter((s) => s.grupo !== "profesor"), base = N.seriesDe("inicial", null);
  const ve = new Set(cat.filter((s) => N.serieVale(base, s)).map((s) => s.id)); ve.add("acor-M"); ve.delete("esc-mayor");
  const aj = N.ajusteDeVisibles("inicial", null, ve, cat);
  assert.deepEqual(aj, { series: ["acor-M"], sacar: ["esc-mayor"] });
  const vuelta = new Set(cat.filter((s) => N.serieVale(N.seriesDe("inicial", null, aj.series, aj.sacar), s)).map((s) => s.id));
  assert.deepEqual([...vuelta].sort(), [...ve].sort());
  assert.deepEqual(N.ajusteDeVisibles("inicial", null, cat.filter((s) => N.serieVale(base, s)).map((s) => s.id), cat), { series: [], sacar: [] });
});
t("simple-1: se le pueden quitar herramientas que trae su nivel o que le dieron (el Entrenador entero, o un solo modo)", () => {
  const cfg = { intermedio: { extras: ["teoria", "codigo", "entrenador"], series: [] } };
  assert.deepEqual(N.extrasDe("intermedio", [], cfg, ["codigo"]), H.limpiar(["teoria", "entrenador"]));
  assert.deepEqual(N.extrasDe("intermedio", [], cfg, ["entrenador"]), ["teoria", "codigo"]);
  assert.deepEqual(N.extrasDe("intermedio", [], cfg, ["entrenador:notas"]).filter((x) => x.startsWith("entrenador")).length, 5);
  assert.deepEqual(N.extrasDe("intermedio", ["modos"], cfg, ["modos"]).includes("modos"), false);
});
t("simple-1: el ajuste leído de la base es sólo ids con forma de id y acotado", () => {
  assert.deepEqual(N.ajusteDe(null), { series: [], sacar: [] });
  const a = N.ajusteDe({ series: ["esc-mayor", "<x>", 5, "g:lineas", "entrenador:notas"], sacar: Array.from({ length: 200 }, (_, i) => "s" + i) });
  assert.deepEqual(a.series, ["esc-mayor", "g:lineas", "entrenador:notas"]); assert.equal(a.sacar.length, 80);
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
  assert.equal(cat.filter((s) => N.serieVale(N.seriesDe("avanzado", null), s)).length, cat.filter((s) => !N.OPTATIVOS.includes(s.grupo)).length);
  for (const [g] of N.GRUPOS_GUIADA) assert.ok(cat.some((s) => s.grupo === g), "grupo sin series: " + g);
});
t("niveles-4: «Escala y acordes» es optativo: no viene con «todas» ni en Avanzado; se prende por nivel o a un alumno, y el equipo (sin lista) lo ve", () => {
  const e = catalogo().find((s) => s.grupo === "estudio"), v = (...a) => N.serieVale(N.seriesDe(...a), e);
  for (const n of N.IDS_NIVEL) assert.equal(v(n, null), false, n);
  assert.ok(v("avanzado", null, [e.id]) && v("avanzado", null, ["g:estudio"]) && v("avanzado", { avanzado: { extras: [], series: ["g:escalas", "g:estudio"] } }) && N.serieVale(null, e));
  const cat = catalogo().filter((s) => s.grupo !== "profesor"), ve = cat.filter((s) => N.serieVale(N.seriesDe("avanzado", null), s)).map((s) => s.id);
  assert.deepEqual(N.ajusteDeVisibles("avanzado", null, [...ve, e.id], cat), { series: [e.id], sacar: [] });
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
t("niveles-5: las pentatónicas son un grupo aparte: Intermedio y Avanzado las siguen viendo, y sacar uno no saca el otro", () => {
  const cat = catalogo(), penta = cat.filter((s) => /penta/.test(s.id) && !s.id.startsWith("mel-"));
  assert.equal(penta.length, 6); assert.ok(penta.every((s) => s.grupo === "penta") && cat.filter((s) => s.grupo === "penta").length === 6);
  for (const s of penta) { assert.ok(!N.serieVale(N.seriesDe("inicial", null), s)); for (const n of ["intermedio", "avanzado"]) assert.ok(N.serieVale(N.seriesDe(n, null), s)); }
  const sin = N.seriesDe("intermedio", null, [], ["g:penta"]); assert.ok(!N.serieVale(sin, penta[0]) && N.serieVale(sin, cat.find((s) => s.id === "esc-mayor")));
});
console.log(`\n  ${ok} pasan, ${mal} fallan`);
process.exit(mal ? 1 : 0);
