// pruebas/acordeon.mjs — la lógica del acordeón a piano (shared/acordeon/acordeon.js, acordeon-2). Sin npm ni red:  node pruebas/acordeon.mjs
// Lo que importa: que el teclado y los bajos de cada modelo sean los de un acordeón de verdad, que cada ejercicio que se ofrece se pueda tocar
// entero en ese instrumento (no se inventa una tecla), que un toque equivocado no avance, que los niveles se abran sólo con vueltas limpias,
// que una canción entre en el teclado corrida de octava sin cambiar la melodía, y que esté habilitable igual en los tres lugares.
// acordeon-2 (8-dic): el modelo real por defecto (17 teclas de Do a Mi, 8 bajos), la meta de minutos, el avance en la cuenta y «mi canción».
import assert from "node:assert/strict";
import fs from "node:fs";
import * as A from "../src/shared/acordeon/acordeon.js";
import { CANCIONES } from "../src/shared/bandoneon/canciones.js";
import { HABILITABLES } from "../src/shared/roles.js";
import { IDS } from "../public/cuenta/habilitaciones.js";
import { NC } from "../src/shared/teoria/color.js";

let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };

t("cada modelo tiene sus teclas, de la más grave a la más aguda, y las negras donde van", () => {
  for (const [id, m] of Object.entries(A.MODELOS)) {
    const tec = A.teclado(id);
    assert.equal(tec.length, m.teclas, id);
    tec.forEach((x, i) => assert.equal(x.midi, m.desde + i));
    assert.deepEqual(tec.filter((x) => x.negra).map((x) => x.pc % 12).every((pc) => [1, 3, 6, 8, 10].includes(pc)), true);
  }
  assert.equal(A.teclado("25-12")[0].nombre, "Sol3"); assert.equal(A.teclado("25-12").at(-1).nombre, "Sol5");
});
t("los bajos: tantos botones como dice el modelo, columnas por quintas con Do en el medio, y el acorde mayor es raíz, tercera y quinta", () => {
  for (const [id, m] of Object.entries(A.MODELOS)) {
    const b = A.bajos(id);
    assert.equal(b.botones.length, m.bajos, id);
    assert.ok(b.raices.includes(0), id + ": tiene Do");
    for (let i = 1; i < b.raices.length; i++) assert.equal((b.raices[i] - b.raices[i - 1] + 12) % 12, 7, id + ": van por quintas");
  }
  const b = A.bajos("25-12");
  assert.deepEqual(b.raices, [10, 5, 0, 7, 2, 9]);   // Sib Fa Do Sol Re La
  assert.deepEqual(b.botones.find((x) => x.id === "M:7").pcs, [7, 11, 2]);   // Sol mayor = Sol Si Re
  assert.deepEqual(A.bajos("26-48").botones.find((x) => x.id === "7:7").pcs, [7, 11, 5]);   // Sol7
});
t("cada ejercicio que se ofrece se puede tocar entero en ese instrumento (si hace falta, corrido de octava)", () => {
  for (const id of Object.keys(A.MODELOS)) {
    const ej = A.ejerciciosPara(id);
    assert.ok(ej.length >= 8, id + ": muy pocos ejercicios (" + ej.length + ")");
    for (const e of ej) for (const p of e.pasos) assert.ok(A.tienePaso(p, A.modeloDe(id)), id + " · " + e.id);
  }
  const cinco = A.ejerciciosPara("25-12").find((e) => e.id === "cinco-do");
  assert.deepEqual(cinco.pasos.map((p) => p.midi), [60, 62, 64, 65, 67, 65, 64, 62, 60]);
  assert.deepEqual(cinco.pasos.map((p) => p.dedo).join(""), "123454321");
  const esc = A.ejerciciosPara("25-12").find((e) => e.id === "escala-do");
  assert.deepEqual(esc.pasos.slice(0, 8).map((p) => p.midi % 12), [0, 2, 4, 5, 7, 9, 11, 0]);
});
t("un toque equivocado no avanza: la derecha pide la tecla exacta y la izquierda el botón exacto", () => {
  assert.ok(A.juzgar({ mano: "R", midi: 60 }, { mano: "R", midi: 60 }));
  assert.ok(!A.juzgar({ mano: "R", midi: 60 }, { mano: "R", midi: 72 }));
  assert.ok(!A.juzgar({ mano: "R", midi: 60 }, { mano: "L", bajo: "bajo:0" }));
  assert.ok(A.juzgar({ mano: "L", bajo: "M:0" }, { mano: "L", bajo: "M:0" }));
  assert.ok(!A.juzgar({ mano: "L", bajo: "M:0" }, { mano: "L", bajo: "bajo:0" }));
  assert.equal(A.pcDePaso({ mano: "L", bajo: "M:7" }), 7);
});
t("se abre según su evolución: un nivel nuevo sólo con una vuelta limpia (≤ 1 error) de cada ejercicio del anterior", () => {
  const ej = A.ejerciciosPara("25-12"), n1 = ej.filter((e) => e.nivel === 1).map((e) => e.id);
  let h = {};
  assert.equal(A.nivelAbierto(ej, h), 1); assert.equal(A.siguiente(ej, h).id, n1[0]);
  for (const id of n1) h = A.anotarVuelta(h, id, 3);           // con muchos errores no abre nada
  assert.equal(A.nivelAbierto(ej, h), 1);
  for (const id of n1) h = A.anotarVuelta(h, id, 1);
  assert.equal(A.nivelAbierto(ej, h), 2);
  assert.deepEqual(h[n1[0]], { limpias: 1, vueltas: 2 });
  for (let k = 0; k < 2; k++) for (const id of n1) h = A.anotarVuelta(h, id, 0);
  assert.equal(A.siguiente(ej, h).nivel, 2);                    // lo dominado ya no se sugiere
});
t("una canción entra en el teclado corrida de octava, sin cambiar la melodía", () => {
  const c = { tempo: 90, notas: [{ t: 0, d: 1, midi: 84 }, { t: 1, d: 1, midi: 86, dedo: "2" }, { t: 2, d: 2, midi: 88 }] };   // Do6 Re6 Mi6: muy agudas
  const r = A.cancionEnAcordeon(c, A.modeloDe("25-12"));
  assert.equal(r.corrimiento, -12); assert.equal(r.faltan, 0);
  assert.deepEqual(r.pasos.map((p) => p.midi), [72, 74, 76]); assert.equal(r.pasos[1].dedo, "2");
  for (const can of CANCIONES) { const x = A.cancionEnAcordeon(can, A.modeloDe("26-48")); assert.ok(x.pasos.length > 0, can.id); }
});
t("los colores son los del manual (la paleta NC) para las doce notas", () => {
  for (let pc = 0; pc < 12; pc++) assert.ok(NC[A.ingles(pc)], "falta el color de " + A.ingles(pc));
});
t("el Acordeón se habilita igual en roles.js, en habilitaciones.js y en las reglas, y entra en la app", () => {
  assert.ok(HABILITABLES.includes("acordeon") && IDS.includes("acordeon"));
  assert.match(fs.readFileSync("firestore.rules", "utf8"), /hasOnly\(\[[^\]]*"acordeon"/);
  const app = fs.readFileSync("src/App.jsx", "utf8");
  assert.match(fs.readFileSync("src/shared/catalogo.js", "utf8"), /acordeon: *\{/); assert.match(app, /tab==="acordeon"&&<AcordeonTab/);
  for (const f of ["src/features/acordeon/AcordeonTab.jsx", "src/features/acordeon/Instrumento.jsx", "src/features/acordeon/Seguimiento.jsx", "src/features/acordeon/useAvanceAcordeon.js", "src/features/estadisticas/AcordeonAlumno.jsx", "src/shared/acordeon/acordeon.js"])
    assert.ok(fs.readFileSync(f, "utf8").split("\n").length <= 400, f + " pasa de 400 líneas");
});
t("en el código no hay nombres de personas: el instrumento se habilita en la base, a quien lo usa", () => {
  for (const f of ["src/features/acordeon/AcordeonTab.jsx", "src/features/acordeon/Instrumento.jsx", "src/features/acordeon/Seguimiento.jsx", "src/features/acordeon/useAvanceAcordeon.js", "src/features/estadisticas/AcordeonAlumno.jsx", "src/shared/acordeon/acordeon.js"])
    assert.ok(!/\b(kala|yacko)\b/i.test(fs.readFileSync(f, "utf8")), f);
});

t("el instrumento de todos los días es el modelo por defecto: 17 teclas de Do4 a Mi5 (10 blancas y 7 negras) y 8 bajos (Fa Do Sol Re, bajo y mayor)", () => {
  assert.equal(A.MODELO_INICIAL, "17-8-do");
  const tec = A.teclado("17-8-do");
  assert.equal(tec[0].nombre, "Do4"); assert.equal(tec.at(-1).nombre, "Mi5");
  assert.equal(tec.filter((x) => !x.negra).length, 10); assert.equal(tec.filter((x) => x.negra).length, 7);
  const b = A.bajos("17-8-do");
  assert.deepEqual(b.raices, [5, 0, 7, 2]);
  assert.deepEqual(b.botones.map((x) => x.id).sort(), ["M:0", "M:2", "M:5", "M:7", "bajo:0", "bajo:2", "bajo:5", "bajo:7"]);
  const ej = A.ejerciciosPara("17-8-do");
  assert.ok(ej.some((e) => e.id === "escala-do"), "la escala de Do entra");
  assert.ok(new Set(ej.map((e) => e.nivel)).size >= 3, "hay al menos tres niveles");
});
t("lo guardado se sanea: una cuenta vacía o un dato raro no rompen nada", () => {
  assert.deepEqual(A.normalizar(undefined), { meta: A.META_INICIAL, hechos: {}, cancion: null });
  const n = A.normalizar({ meta: 7, hechos: { "cinco-do": { limpias: "2", vueltas: 3.7 }, "MAL ID!": { limpias: 9 } }, cancion: { id: "x", historial: [{ d: "nada", p: 5 }, { d: "2026-12-08", p: 140 }] } });
  assert.equal(n.meta, A.META_INICIAL);
  assert.deepEqual(n.hechos, { "cinco-do": { limpias: 2, vueltas: 3 } });
  assert.deepEqual(n.cancion.historial, [{ d: "2026-12-08", p: 100 }]);
  assert.equal(A.normalizar({ meta: 20 }).meta, 20);
});
t("lo del teléfono se junta con lo de la cuenta sin perder nada: de cada ejercicio, lo mejor de los dos", () => {
  const j = A.juntar({ meta: 20, hechos: { a: { limpias: 1, vueltas: 4 } } }, { meta: 10, hechos: { a: { limpias: 3, vueltas: 3 }, b: { limpias: 0, vueltas: 1 } } });
  assert.equal(j.meta, 20);
  assert.deepEqual(j.hechos, { a: { limpias: 3, vueltas: 4 }, b: { limpias: 0, vueltas: 1 } });
});
t("«mi canción»: elegirla empieza de cero, cada vuelta entera anota la última, la mejor y una marca por día", () => {
  assert.equal(A.precision(20, 0), 100); assert.equal(A.precision(20, 5), 80); assert.equal(A.precision(0, 0), 0);
  let a = A.elegirCancion({}, { id: "cumparsita", titulo: "La Cumparsita" });
  a = A.anotarCancion(a, "cumparsita", 60, "2026-12-08");
  a = A.anotarCancion(a, "cumparsita", 75, "2026-12-08");
  a = A.anotarCancion(a, "otra", 100, "2026-12-08");             // otra canción no cuenta
  a = A.anotarCancion(a, "cumparsita", 70, "2026-12-09");
  assert.deepEqual({ ...a.cancion, historial: undefined }, { id: "cumparsita", titulo: "La Cumparsita", intentos: 3, mejor: 75, ultima: 70, historial: undefined });
  assert.deepEqual(a.cancion.historial, [{ d: "2026-12-08", p: 75 }, { d: "2026-12-09", p: 70 }]);
  assert.equal(A.elegirCancion(a, { id: "cumparsita" }).cancion.intentos, 3, "volver a elegir la misma no la borra");
  assert.equal(A.elegirCancion(a, { id: "otra", titulo: "Otra" }).cancion.intentos, 0);
  for (let k = 0; k < 20; k++) a = A.anotarCancion(a, "cumparsita", 50, "2027-01-" + String(k + 1).padStart(2, "0"));
  assert.equal(a.cancion.historial.length, 12);
});
t("los minutos de la meta salen de lo que ya mide la app (min.acordeon por día), con los días sin práctica en cero", () => {
  const docs = [{ id: "2026-12-08", min: { acordeon: 16, guiada: 30 } }, { id: "2026-12-06", min: { acordeon: 4 } }, { id: "2026-11-01", min: { acordeon: 99 } }];
  const d = A.minutosPorDia(docs, "2026-12-08", 15);
  assert.equal(d.length, 7); assert.equal(d[0].dia, "2026-12-02"); assert.equal(d.at(-1).dia, "2026-12-08");
  assert.deepEqual(d.slice(-3).map((x) => [x.min, x.llego]), [[4, false], [0, false], [16, true]]);
  assert.equal(A.minutosPorDia([], "2026-03-01", 15)[0].dia, "2026-02-23", "cruza el mes");
});
t("el resumen para quien acompaña: meta, minutos de hoy y de la semana, nivel, dominados y la canción", () => {
  const ej = A.ejerciciosPara("17-8-do"), n1 = ej.filter((e) => e.nivel === 1).map((e) => e.id);
  let h = {}; for (let k = 0; k < A.DOMINADO; k++) for (const id of n1) h = A.anotarVuelta(h, id, 0);
  const r = A.resumen({ meta: 10, hechos: h }, [{ id: "2026-12-08", min: { acordeon: 12 } }, { id: "2026-12-07", min: { acordeon: 3 } }], "2026-12-08");
  assert.equal(r.meta, 10); assert.equal(r.hoy, 12); assert.equal(r.semana, 15); assert.equal(r.diasConMeta, 1);
  assert.equal(r.nivel, 2); assert.equal(r.dominados, n1.length); assert.equal(r.ejercicios, ej.length); assert.equal(r.cancion, null);
  assert.ok(r.siguiente);
});
t("una canción con partes se toca también de a una: la octava se elige sobre la canción entera y cada parte se recorta después", () => {
  const c = { tempo: 90, notas: [{ t: 0, d: 1, midi: 84 }, { t: 1, d: 1, midi: 86 }, { t: 4, d: 1, midi: 88 }, { t: 5, d: 1, midi: 86 }], partes: [{ t: 0, nombre: "Estrofa 1" }, { t: 4, nombre: "Estribillo" }] };
  const ps = A.partesEnAcordeon(c, A.modeloDe("17-8-do"));
  assert.deepEqual(ps.map((p) => p.nombre), ["Estrofa 1", "Estribillo"]);
  assert.deepEqual(ps[1].pasos.map((p) => p.midi), [76, 74]);                 // corrida igual que en la canción entera (−12)
  assert.equal(ps.reduce((n, p) => n + p.pasos.length, 0), A.cancionEnAcordeon(c, A.modeloDe("17-8-do")).pasos.length);
  assert.deepEqual(A.partesEnAcordeon({ notas: c.notas }, A.modeloDe("17-8-do")), [], "sin partes, nada");
});
t("el avance va a la cuenta (progreso/{uid}) y en «Ver como» no se guarda nada", () => {
  const hook = fs.readFileSync("src/features/acordeon/useAvanceAcordeon.js", "utf8");
  assert.match(hook, /__PROG/); assert.match(hook, /!previa/);
  assert.match(fs.readFileSync("src/App.jsx", "utf8"), /<AcordeonTab previa=\{!!verComo\}/);
  assert.match(fs.readFileSync("src/Puerta.jsx", "utf8"), /window\.__PROG = /);
  const reglas = fs.readFileSync("firestore.rules", "utf8");
  assert.match(reglas, /match \/progreso\/\{uid\} \{\s*allow read: if veAvance\(uid\);/, "lo lee quien acompaña, sin regla nueva");
});

// acordeon-6 (8-dic-2026): la cascada, con los motores de la pestaña Canciones del bandoneón
const CB = await import("../src/shared/bandoneon/cancion.js"), G = await import("../src/shared/bandoneon/guiada.js");
t("cascada: cada tecla tiene su lugar en el teclado (las blancas lo llenan sin huecos; cada negra entre sus dos blancas)", () => {
  for (const id of Object.keys(A.MODELOS)) {
    const g = A.geometriaTeclado(id), bl = g.filter((x) => !x.negra);
    assert.ok(Math.abs(bl.reduce((s, x) => s + x.w, 0) - 100) < 1e-6 && bl.every((x, i) => i === 0 || Math.abs(x.x - (bl[i - 1].x + bl[i - 1].w)) < 1e-6), id);
    g.forEach((x, i) => { if (x.negra && g[i - 1] && g[i + 1]) assert.ok(x.x > g[i - 1].x && x.x + x.w < g[i + 1].x + g[i + 1].w, id + " " + x.nombre); });
  }
});
t("cascada: la canción conserva tiempos y duraciones; una parte empieza en cero y con la octava de la canción entera", () => {
  const c = { id: "x", titulo: "Prueba", tempo: 80, notas: [{ t: 0, d: 1, midi: 60 }, { t: 1, d: 0.5, midi: 62, dedo: 2 }, { t: 2, d: 2, midi: 64 }], partes: [{ nombre: "A", t: 0 }, { nombre: "B", t: 2 }] };
  const p = A.prepAcordeon(c, "17-8-do");
  assert.deepEqual(p.notas.map((n) => [n.id, n.t, n.d, n.dedo || ""]), [["R:60", 0, 1, ""], ["R:62", 1, 0.5, "2"], ["R:64", 2, 2, ""]]);
  assert.equal(p.fin, 4); assert.equal(p.tempo, 80);
  const b = A.prepAcordeon(c, "17-8-do", "B"); assert.equal(b.titulo, "Prueba · B"); assert.deepEqual(b.notas.map((n) => [n.midi, n.t]), [[64, 0]]); assert.equal(b.desde, c.partes.find((x) => x.nombre === "B").t, "la parte sabe dónde empieza (para la grabación)"); assert.equal(p.desde, 0);
  assert.equal(A.prepAcordeon({ id: "v", notas: [] }, "17-8-do"), null);
});
t("cascada: los ejercicios de la derecha van con su dedo, una negra por paso; los que usan los bajos, no", () => {
  const ej = A.ejerciciosPara("17-8-do"), d = ej.find((e) => e.id === "cinco-do"), p = A.prepEjercicio(d);
  assert.deepEqual(p.notas.map((n) => n.dedo).join(""), "123454321"); assert.deepEqual(p.notas.map((n) => n.t), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(A.prepEjercicio(ej.find((e) => e.id === "bajo-do")), null); assert.equal(A.prepEjercicio(ej.find((e) => e.id === "juntas-do")), null);
});
t("cascada: Espera y Ritmo son los del bandoneón — la tecla equivocada no avanza, la justa sí, a tiempo dentro de 150 ms", () => {
  const p = A.prepEjercicio(A.ejerciciosPara("17-8-do").find((e) => e.id === "do-re-mi"));
  const ej = CB.ejercicioDeCancion({ ...p, mano: "R", notas: p.notas.map((n) => ({ ...n, fuelle: "abre" })) });
  let st = G.estadoInicial(), r = G.tocar(ej, st, "R:62"); assert.equal(r.res, "mal"); assert.equal(r.st.paso, 0);
  r = G.tocar(ej, r.st, "R:60"); assert.equal(r.res, "bien"); assert.equal(r.st.paso, 1);
  const ms = 1000;   // 60 por minuto: un tiempo = 1000 ms
  let rt = CB.ritmoToque(p, CB.ritmoInicial(p), "R:60", 0.1, ms); assert.equal(rt.res, "tiempo");
  rt = CB.ritmoToque(p, rt.st, "R:62", 1.25, ms); assert.equal(rt.res, "casi");
  rt = CB.ritmoToque(p, rt.st, "R:60", 2, ms); assert.equal(rt.res, "mal");
});

// ── acordeon-7 (9-dic-2026, Mauro: «mantener el sonido de la tecla todo el tiempo que esté presionada») ──
await (async () => {
  // Un AudioContext de mentira: anota cuándo se pide parar la fuente.
  const log = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const nodo = (tipo) => ({ tipo, gain: param(), frequency: param(), connect() {}, start() { log.push(tipo + ":start"); }, stop(t) { log.push(tipo + ":stop@" + t); } });
  const ctx = { state: "running", currentTime: 5, destination: {}, resume() {}, createGain: () => nodo("gain"), createOscillator: () => nodo("osc") };
  globalThis.window = { AudioContext: function () { return ctx; } };
  const { tonoSostenido } = await import("../src/shared/audio/audio.js");
  const { crearVoces } = await import("../src/features/acordeon/voces.js");
  await t("tonoSostenido: suena sin parar hasta que se suelta, y soltar apaga una sola vez", () => {
    const h = tonoSostenido("C", 4); assert.ok(h && typeof h.soltar === "function");
    assert.ok(log.some((x) => x === "osc:start"), "sin muestras cargadas suena el sintetizador");
    assert.ok(!log.some((x) => x.includes(":stop")), "mientras la tecla está apoyada nadie pide parar");
    h.soltar(); h.soltar();
    assert.equal(log.filter((x) => x.includes(":stop")).length, 1, "se apaga una sola vez, un instante después de soltar (no a un largo fijo)");
    assert.ok(parseFloat(log.find((x) => x.includes(":stop")).split("@")[1]) < ctx.currentTime + 0.5);
  });
  await t("las voces: abrir una tecla la deja sonando, cerrarla la apaga, y abrir otra no corta la primera", () => {
    log.length = 0; const v = crearVoces();
    v.abrir(60); v.abrir(64); assert.equal(v.suenan(), 2);
    v.cerrar(60); assert.equal(v.suenan(), 1); assert.equal(log.filter((x) => x.includes(":stop")).length, 1);
    v.cerrarTodas(); assert.equal(v.suenan(), 0);
  });
  delete globalThis.window;
})();
t("el teclado avisa cuándo sube el dedo, y la cascada deja sonar la tecla mientras se apoya (ya no un largo fijo de 0,5 s)", () => {
  const ins = fs.readFileSync(new URL("../src/features/acordeon/Instrumento.jsx", import.meta.url), "utf8");
  assert.ok(/onPointerUp=/.test(ins) && /onPointerCancel=/.test(ins) && /onPointerLeave=/.test(ins), "pointerup, cancel y leave apagan la tecla");
  const hook = fs.readFileSync(new URL("../src/features/acordeon/useCancionAcordeon.js", import.meta.url), "utf8");
  const toque = hook.slice(hook.indexOf("const toque = useCallback"), hook.indexOf("return { fase"));
  assert.ok(/voces\.current\.abrir\(midi\)/.test(toque) && !/sonarMidi/.test(toque), "el toque abre una voz sostenida");
  const esc = fs.readFileSync(new URL("../src/features/acordeon/Escenario.jsx", import.meta.url), "utf8");
  assert.ok(/onSuelta=\{\(t\) => m\.suelta\(t\.midi\)\}/.test(esc), "la cascada apaga la voz al soltar");
});

t("la mano izquierda (acordes-1): del acorde sale bajo–acorde–bajo–acorde en 4/4 y bajo–acorde–acorde en 3/4, y lo que el modelo no tiene se saltea", () => {
  const c = { compas: [4, 4], tempo: 100, acordes: [{ t: 0, d: 4, r: 7, f: "M" }, { t: 4, d: 4, r: 0, f: "M" }] };
  const ev = A.izquierdaDe(c, "17-8-do");
  assert.deepEqual(ev.slice(0, 4).map((e) => e.id), ["bajo:7", "M:7", "bajo:7", "M:7"]);
  assert.deepEqual(ev.slice(4, 8).map((e) => e.id), ["bajo:0", "M:0", "bajo:0", "M:0"]);
  assert.deepEqual(ev.map((e) => e.t), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(ev[0].midis, [43]); assert.deepEqual(ev[1].midis, [55, 59, 62], "Sol mayor: Sol Si Re");
  const v = A.izquierdaDe({ ...c, compas: [3, 4] }, "17-8-do").slice(0, 3);
  assert.deepEqual(v.map((e) => e.tipo), ["bajo", "acorde", "acorde"]);
  assert.deepEqual(A.izquierdaDe({ compas: [4, 4], acordes: [{ t: 0, d: 4, r: 6, f: "M" }] }, "17-8-do"), [], "Fa# no está en un acordeón de 8 bajos");
  assert.deepEqual(A.izquierdaDe({ compas: [4, 4] }, "17-8-do"), [], "sin acordes no hay nada");
  for (const e of ev) assert.ok(A.bajos("17-8-do").botones.some((b) => b.id === e.id), "todo botón existe");
});
t("prepAcordeon lleva la mano izquierda, y una parte la recorta con los tiempos desde cero", () => {
  const notas = Array.from({ length: 16 }, (_, i) => ({ t: i, d: 1, midi: 67 + (i % 3) }));
  const c = { id: "x", titulo: "X", tempo: 100, compas: [4, 4], notas, partes: [{ nombre: "A", t: 0 }, { nombre: "B", t: 8 }], acordes: [{ t: 0, d: 16, r: 7, f: "M" }] };
  const todo = A.prepAcordeon(c, "17-8-do"), b = A.prepAcordeon(c, "17-8-do", "B");
  assert.equal(todo.izq.length, 16);
  assert.equal(b.izq.length, 8); assert.equal(b.izq[0].t, 0); assert.equal(b.izq[0].id, "bajo:7");
  assert.deepEqual(A.prepAcordeon({ ...c, acordes: undefined }, "17-8-do").izq, []);
});
t("la mano izquierda llega a la cascada: el hook la lleva y el escenario la muestra con Ahora / Sigue; guardar la conserva", () => {
  const lee = (r) => fs.readFileSync(new URL(r, import.meta.url), "utf8");
  const hook = lee("../src/features/acordeon/useCancionAcordeon.js"), esc = lee("../src/features/acordeon/Escenario.jsx"), dat = lee("../public/cuenta/contenido-datos.js");
  assert.ok(/p\.izq/.test(hook) && /return \{ fase, lit, izq/.test(hook));
  assert.ok(/Ahora: \{m\.izq\.ahora/.test(esc) && /Sigue: \{m\.izq\.sigue/.test(esc) && /<Bajos /.test(esc));
  assert.ok(/acordes/.test(dat), "al corregir una canción no se pierde la mano izquierda");
});

console.log(`\n  ${ok} pasadas, ${mal} fallidas\n`);
process.exit(mal ? 1 : 0);
