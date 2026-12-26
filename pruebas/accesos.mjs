// pruebas/accesos.mjs — la lista para tildar qué tiene un alumno (accesos-1, 26-dic-2026), con node a secas. Lo que cuida: que esté TODO lo que existe, en su sección y una sola vez; que lo que se tilda
// sea exactamente lo que el alumno termina viendo (ida y vuelta, con muchas combinaciones al azar); y que de un alumno se guarde sólo la diferencia con su nivel.
import assert from "node:assert/strict";
import * as N from "../public/cuenta/niveles.js";
import * as H from "../public/cuenta/habilitaciones.js";
import * as A from "../src/shared/accesos.js";
import { puedeVerTab } from "../src/shared/roles.js";
import { DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { contexto, itemDe } from "../src/shared/bandoneon/guiada.js";
const L = DEFS_L.map((b) => ({ ...b })), R = DEFS_R.map((b) => ({ ...b }));
let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓", n); } catch (e) { mal++; console.log("  ✖", n, "—", e.message); } };
const igual = (a, b, m) => assert.deepEqual([...a].sort(), [...b].sort(), m);
const S = A.secciones(H, N), hojas = A.todasLasHojas(H, N);
let sem = 7; const azar = () => { sem = (sem * 1103515245 + 12345) % 2147483648; return sem / 2147483648; };
const alAzar = () => { const p = azar(), v = new Set(hojas.filter(() => azar() < p)); if (azar() < 0.5) { const f = S.flatMap((s) => s.filas).filter(() => azar() < 0.3); for (const x of f) for (const h of A.hojasDe(x)) if (azar() < 0.5) v.add(h); else v.delete(h); } return v; };

t("está todo lo que existe, una sola vez: cada ejercicio, cada herramienta, cada modo del Entrenador y las básicas", () => {
  assert.equal(new Set(hojas).size, hojas.length);
  igual(hojas, [...A.SERIES.map((s) => s.id), ...H.IDS.filter((x) => x !== "entrenador"), ...H.MODOS.map(H.idModo), ...N.BASICAS]);
});
t("va por sección, con nombre, y cada grupo de la guiada tiene ejercicios", () => {
  assert.deepEqual(S.map((s) => s.id), ["guiada", "practicar", "fundamentos", "armonia"]);
  for (const s of S) for (const f of s.filas) { assert.ok(s.titulo && f.titulo, f.id); if (f.hojas) assert.ok(f.hojas.length && f.hojas.every((h) => h.titulo), f.id); }
});
t("lo de base: Principiante no trae herramientas ni optativos, y todos traen Canciones, Colores y Quintas", () => {
  for (const n of N.IDS_NIVEL) { const v = A.tildadas(H, N, n, null); for (const b of N.BASICAS) assert.ok(v.has(b)); assert.ok(!v.has("teoria") && !v.has("est-mayor-3") && !v.has("mel-mayor"), n); }
});
t("un nivel: lo que se tilda es lo que se ve (300 combinaciones), y pasa entero por el documento que se guarda", () => {
  for (let i = 0; i < 300; i++) { const v = alAzar(); if (!A.SERIES.some((s) => v.has(s.id))) v.add("esc-mayor");
    const doc = N.docNiveles({ intermedio: A.aPaquete(H, N, v) }, { id: "x" }, 1); igual(A.tildadas(H, N, "intermedio", doc), v, "caso " + i); }
});
t("«todos los ejercicios» se guarda abierto (lo que se sume después entra solo), sin los optativos", () => {
  const v = A.tildadas(H, N, "avanzado", null); assert.deepEqual(A.aPaquete(H, N, v), { extras: [], series: [], sacar: [] });
  assert.ok(A.aPaquete(H, N, A.poner(v, ["mel-mayor"], true)).series.includes("mel-mayor"));
});
t("un alumno: sobre cualquier nivel, lo que se tilda es lo que ve (400 combinaciones), con lo que ya tenía", () => {
  for (let i = 0; i < 400; i++) {
    const p = alAzar(); p.add("esc-mayor"); const cfg = { inicial: A.aPaquete(H, N, p) }, tenia = H.limpiar([...alAzar()]), v = alAzar(), g = A.aAlumno(H, N, "", cfg, v, tenia);
    assert.ok(g.series.length <= 80 && g.sacar.length <= 80 && g.extras.length <= 16);
    igual(A.tildadas(H, N, "", cfg, { extras: g.extras, ...N.ajusteDe(g) }), v, "caso " + i);
  }
});
t("de un alumno se guarda sólo la diferencia: sin tocar nada, nada", () => {
  const cfg = { intermedio: { extras: ["teoria", "entrenador"], series: ["g:escalas"], sacar: ["circle"] } }, base = A.tildadas(H, N, "intermedio", cfg);
  assert.deepEqual(A.aAlumno(H, N, "intermedio", cfg, base), { extras: [], series: [], sacar: [] });
  assert.deepEqual(A.aAlumno(H, N, "intermedio", cfg, A.poner(A.poner(base, ["circle", "modos", "mel-mayor"], true), ["teoria", "entrenador:notas", "esc-crom"], false)), { extras: ["modos"], series: ["circle", "mel-mayor"], sacar: ["esc-crom", "teoria", "entrenador:notas"] });
});
t("destildar Canciones, Colores o Quintas las saca de verdad de la app del alumno (y de la de nadie más)", () => {
  const o = N.ocultasDe("inicial", { inicial: { extras: [], series: ["g:lineas"], sacar: ["cancion", "circle"] } }, ["circle"], ["colors"]); assert.deepEqual(o, ["cancion", "colors"]);
  assert.ok(!puedeVerTab("alumno", "cancion", { ocultas: o }) && !puedeVerTab("alumno", "colors", { ocultas: o }) && puedeVerTab("alumno", "circle", { ocultas: o }) && puedeVerTab("alumno", "guiada", { ocultas: o }) && puedeVerTab("alumno", "tareas", { ocultas: o }));
  assert.ok(puedeVerTab("alumno", "cancion", {}) && puedeVerTab("profesor", "cancion", { ocultas: o }));
});
t("las melodías de la Práctica guiada: en cada mano y fuelle, la misma todo el día y otra al siguiente, y cierran en la tónica", () => {
  for (const s of A.SERIES.filter((x) => x.grupo === "melodias")) for (const f of ["abre", "cierra"]) for (const mano of ["L", "R"]) {
    const ctx = contexto(L, R, f), a = s.armar(ctx, { mano, dia: 5 }), b = s.armar(ctx, { mano, dia: 5 }), c = s.armar(ctx, { mano, dia: 6 }), de = (l) => JSON.stringify(l.map((e) => e.pasos.map((p) => p.notas[0].midi)));
    assert.ok(a.length >= 8, [s.id, f, mano, a.length].join()); assert.equal(de(a), de(b)); assert.notEqual(de(a), de(c)); assert.equal(new Set(a.map((e) => e.id)).size, a.length);
    for (const e of a) assert.ok(e.pasos.length > 20 && e.pasos.at(-1).notas[0].rot === "1" && e.pasos.every((p) => p.notas.length === 1), e.id);
  }
});
console.log(`\n  ${ok} pasan, ${mal} fallan`);
process.exit(mal ? 1 : 0);
