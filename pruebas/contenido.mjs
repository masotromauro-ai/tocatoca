// pruebas/contenido.mjs — la etapa 5 y 6 sin navegador: el texto de una canción, los dedos, el acceso a la base (de mentira) y las tareas que abren un ejercicio.
// Sin npm ni red:  node pruebas/contenido.mjs
import assert from "node:assert/strict";
import { DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { contexto } from "../src/shared/bandoneon/guiada.js";
import { catalogo, seriesDeTareas } from "../src/shared/bandoneon/guiada-series.js";
import { CANCIONES } from "../src/shared/bandoneon/canciones.js";
import { preparar, validar } from "../src/shared/bandoneon/cancion.js";
import * as T from "../src/shared/canciones/texto.js";
import { aCancion, juntar, paraLaClase } from "../src/shared/canciones/lista.js";
import * as D from "../public/cuenta/contenido-datos.js";

let ok = 0, mal = 0;
const t = async (n, f) => { try { await f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };

// ── El texto de una canción ──
await t("una nota se lee con su octava, su duración y su dedo", () => {
  const { notas, errores } = T.textoANotas("Re4:3 Fa#4:1@2 Mib4:0.5 Do5:1,5@1/2");
  assert.deepEqual(errores, []);
  assert.deepEqual(notas, [{ t: 0, d: 3, midi: 62 }, { t: 3, d: 1, midi: 66, nom: "Fa#", dedo: "2" }, { t: 4, d: 0.5, midi: 63, nom: "Mib" }, { t: 4.5, d: 1.5, midi: 72, dedo: "1/2" }]);
});
await t("un silencio mueve el reloj y no suena", () => {
  const { notas } = T.textoANotas("Do4:1 R:2 Re4:1 r Mi4");
  assert.deepEqual(notas.map((n) => [n.t, n.d]), [[0, 1], [3, 1], [5, 1]], "R sin número vale un tiempo; una nota sin duración, uno");
});
await t("sin duración una nota vale un tiempo; Do4 es el do central; los bemoles y sostenidos valen igual de las dos formas", () => {
  assert.equal(T.leerNota("Do4").midi, 60); assert.equal(T.leerNota("La4").midi, 69); assert.equal(T.leerNota("Si♭3").midi, 58);
  assert.equal(T.leerNota("Dob4").midi, 59, "Do bemol baja un semitono");
  assert.equal(T.leerNota("Fa♯4").nom, "Fa#"); assert.equal(T.leerNota("Fa4").nom, undefined); assert.equal(T.leerNota("Ñ4"), null);
});
await t("lo que no se entiende se dice con la pieza, y no se inventa una nota", () => {
  const r = T.textoANotas("Re4:1 Xx4 Fa#:2 Mi4:0 Sol4:1@9 La4:-1");
  assert.equal(r.notas.length, 1);
  assert.equal(r.errores.length, 5);
  assert.ok(r.errores.some((e) => /Xx4/.test(e)) && r.errores.some((e) => /dedo/.test(e)) && r.errores.some((e) => /duración/.test(e)));
});
await t("la canción del sitio se escribe como texto y vuelve idéntica (con sus silencios, bemoles y sostenidos)", () => {
  for (const c of CANCIONES) {
    const txt = T.notasATexto(c.notas), r = T.textoANotas(txt);
    assert.deepEqual(r.errores, []); assert.deepEqual(r.notas, c.notas, c.id);
  }
});
await t("el compás se lee 4/4, 6/8 y no 0/4 ni «cuatro»", () => {
  assert.deepEqual(T.leerCompas("4/4"), [4, 4]); assert.deepEqual(T.leerCompas(" 6 / 8 "), [6, 8]);
  assert.equal(T.leerCompas("0/4"), null); assert.equal(T.leerCompas("cuatro"), null);
});
const FORM = { titulo: "Mi canción", autor: "", credito: "", tonalidad: "", tempo: "90", compas: "4/4", mano: "R", texto: "Re4:1 Mi4:1 Fa#4:2" };
await t("el formulario completo da una canción lista para guardar, sin dueño ni fechas (eso lo pone la base)", () => {
  const r = T.cancionDeFormulario(FORM);
  assert.deepEqual(r.errores, []);
  assert.deepEqual(Object.keys(r.c).sort(), ["autor", "compas", "credito", "mano", "notas", "tempo", "titulo", "tonalidad"]);
  assert.equal(r.c.tempo, 90); assert.deepEqual(r.c.compas, [4, 4]); assert.equal(r.c.notas.length, 3);
  assert.deepEqual(T.formularioDeCancion(r.c).texto, "Re4:1 Mi4:1 Fa#4:2");
});
await t("el formulario dice qué falta: título, tempo, compás, mano y notas", () => {
  for (const [campo, valor, frag] of [["titulo", "  ", /título/i], ["tempo", "900", /tempo/i], ["compas", "x", /compás/i], ["mano", "", /mano/i], ["texto", "", /una nota/i], ["texto", "Zz9", /no se entiende/]]) {
    const r = T.cancionDeFormulario({ ...FORM, [campo]: valor });
    assert.equal(r.c, null, campo); assert.ok(r.errores.some((e) => frag.test(e)), campo + ": " + r.errores.join("|"));
  }
  const muchas = T.cancionDeFormulario({ ...FORM, texto: Array.from({ length: 401 }, () => "Do4:1").join(" ") });
  assert.ok(muchas.c === null && muchas.errores.some((e) => /400/.test(e)), "más de 400 notas no entran (lo exige la regla)");
});
await t("el dedo viaja con la nota hasta el botón: preparar() lo conserva", () => {
  const L = DEFS_L.map((b) => ({ ...b })), R = DEFS_R.map((b) => ({ ...b }));
  const c = T.cancionDeFormulario({ ...FORM, texto: "Do4:1@1 Re4:1@2 Mi4:1" }).c;
  const { prep, falta } = preparar({ ...c, id: "x" }, L, R);
  assert.ok(prep, "se puede tocar: " + JSON.stringify(falta));
  assert.deepEqual(prep.notas.map((n) => n.dedo), ["1", "2", undefined]);
  assert.deepEqual(validar({ ...c, id: "x" }), []);
});

// ── Los dedos de un ejercicio ──
await t("los dedos se leen como texto: «-» es un paso sin dedo y lo raro se avisa", () => {
  assert.deepEqual(T.leerDedos("2 1 - 3 1/2"), { dedos: ["2", "1", "", "3", "1/2"], malos: [] });
  assert.deepEqual(T.leerDedos("2 6 x").malos, ["6", "x"]);
  assert.equal(T.dedosATexto(["2", "", "3"]), "2 - 3");
});
const L = DEFS_L.map((b) => ({ ...b })), R = DEFS_R.map((b) => ({ ...b }));
const ctx = contexto(L, R, "abre");
const escala = catalogo().find((s) => s.id === "esc-mayor").armar(ctx, { mano: "R", dir: "sube" })[0];
await t("un ejercicio recibe los dedos del mapa por su id, sin pisar lo que dejó el profesor ni cambiar el original", () => {
  const mapa = { [escala.id]: "1 2 3 1 2 3 4 5" };
  const e = T.conDigitacion(escala, mapa);
  assert.deepEqual(T.dedosDeEjercicio(e), ["1", "2", "3", "1", "2", "3", "4", "5"]);
  assert.deepEqual(T.dedosDeEjercicio(escala), Array(8).fill(""), "el original no se toca");
  const conProfe = { ...escala, pasos: escala.pasos.map((p, i) => (i === 0 ? { ...p, notas: [{ ...p.notas[0], dedo: "4" }] } : p)) };
  assert.equal(T.dedosDeEjercicio(T.conDigitacion(conProfe, mapa))[0], "4", "lo del profesor manda");
  assert.equal(T.conDigitacion(escala, {}), escala); assert.equal(T.conDigitacion(escala, null), escala);
  assert.equal(T.conDigitacion(escala, { [escala.id]: "1 2" }).pasos[5].notas[0].dedo, undefined, "si faltan dedos, los pasos de más quedan sin dedo");
});

// ── Partes (tandas): «[Estrofa_1]» en el texto ──
await t("las partes se marcan con [Nombre] en el texto y viajan de ida y vuelta", () => {
  const txt = "[Estrofa_1] Re4:1 Mi4:1 R:1 [Estribillo] Fa4:2 Sol4:1";
  const r = T.textoANotas(txt);
  assert.deepEqual(r.errores, []); assert.deepEqual(r.partes, [{ nombre: "Estrofa 1", t: 0 }, { nombre: "Estribillo", t: 3 }]);
  assert.equal(T.notasATexto(r.notas, r.partes), txt, "el texto vuelve igual");
  const sil = T.textoANotas("Re4:1 R:1 [B] Mi4:1"); assert.equal(sil.partes[0].t, 2, "un silencio antes de la marca queda en la parte anterior");
  assert.equal(T.notasATexto(sil.notas, sil.partes), "Re4:1 R:1 [B] Mi4:1");
  const vac = T.textoANotas("[A] Re4:1 [B]"); assert.match(vac.errores.join(), /«B» no tiene notas/);
  assert.deepEqual(T.textoANotas("Re4:1 Mi4:1").partes, [], "sin marcas no hay partes");
  const c = T.cancionDeFormulario({ ...FORM, texto: txt }).c; assert.equal(c.partes.length, 2); assert.equal(T.formularioDeCancion(c).texto, txt);
  assert.equal(T.cancionDeFormulario(FORM).c.partes, undefined, "una canción sin partes no lleva el campo");
});

// ── La lista que ve cada persona ──
const doc = (id, extra = {}) => ({ id, titulo: "T" + id, autor: "", tempo: 80, compas: [4, 4], mano: "R", notas: T.textoANotas("Do4:1 Re4:1").notas, publicada: false, dueno: "a1", duenoNombre: "Ana", creada: 1, editada: 1, ...extra });
await t("la lista junta las del sitio con las de la base y deja afuera las rotas", () => {
  const base = [doc("p1", { publicada: true, dueno: "adm" }), doc("m1"), doc("rota", { notas: [{ t: 0, d: 1, midi: 5 }] }), doc("ajena", { dueno: "b2" })];
  const l = juntar(base, "a1");
  assert.equal(l.length, CANCIONES.length + 2, "las del sitio, la publicada y la propia; la sin publicar de otro no se ofrece para practicar (el administrador la revisa en Contenido)");
  assert.ok(!l.some((c) => c.dbId === "rota"), "una canción con notas inválidas no se ofrece");
  assert.equal(l[0].origen, "sitio"); assert.equal(l.at(-1).dbId, "m1", "las propias, al final");
  assert.equal(aCancion(doc("z")).id, "b-z", "el id de la base no choca con el del sitio");
});

// ── El acceso a la base, con una base de mentira ──
const BD = new Map(); let sec = 0;
const ref = (...p) => ({ ruta: p.join("/"), id: p[p.length - 1] });
const F = {
  collection: (_d, ...p) => ({ coleccion: p.join("/") }), doc: (a, ...p) => (a.coleccion ? { ruta: a.coleccion + "/auto" + ++sec, id: "auto" + sec } : ref(...p)),
  where: (c, op, v) => ({ c, op, v }), query: (col, w) => ({ ...col, w }), deleteField: () => "__borrar__",
  getDocs: async (q) => ({ docs: [...BD.keys()].filter((k) => k.startsWith(q.coleccion + "/") && (!q.w || (q.w.op === "array-contains" ? (BD.get(k)[q.w.c] || []).includes(q.w.v) : BD.get(k)[q.w.c] === q.w.v))).map((k) => ({ id: k.split("/").pop(), data: () => BD.get(k) })) }),
  getDoc: async (r) => ({ exists: () => BD.has(r.ruta), data: () => BD.get(r.ruta) }),
  setDoc: async (r, d, o) => {
    if (o && o.merge) { const a = BD.get(r.ruta) || {}; const n = { ...a, ...d, ...(d.mapa ? { mapa: { ...(a.mapa || {}) } } : {}) }; for (const [k, v] of Object.entries(d.mapa || {})) { if (v === "__borrar__") delete n.mapa[k]; else n.mapa[k] = v; } BD.set(r.ruta, n); } else BD.set(r.ruta, d);
  },
  deleteDoc: async (r) => { BD.delete(r.ruta); },
};
const fb = { F, db: {} };
const adm = D.crearApi(fb, { id: "adm", rol: "admin", activo: true, nombre: "Mariano" }, () => 100);
const ana = D.crearApi(fb, { id: "a1", rol: "alumno", activo: true, nombre: "Ana" }, () => 200);
const beto = D.crearApi(fb, { id: "b2", rol: "alumno", activo: true, nombre: "Beto" }, () => 300);
const baja = D.crearApi(fb, { id: "x", rol: "alumno", activo: false }, () => 400);
const base1 = T.cancionDeFormulario(FORM).c;
const aCancion0 = (d) => ({ ...d, id: d.id });   // el documento tal cual lo devuelve la base (juntar le pone el id «b-…»)
let idAna;

await t("un alumno guarda la suya: queda a su nombre y SIN publicar", async () => {
  const r = await ana.guardar(base1); idAna = r.id;
  const d = BD.get("canciones/" + idAna);
  assert.equal(d.dueno, "a1"); assert.equal(d.publicada, false); assert.equal(d.duenoNombre, "Ana"); assert.equal(d.creada, 200);
  assert.deepEqual(Object.keys(d).sort(), ["autor", "compas", "creada", "credito", "dueno", "duenoNombre", "editada", "mano", "notas", "para", "publicada", "tempo", "titulo", "tonalidad"], "sólo los campos que las reglas aceptan");
});
await t("el administrador la publica; el alumno no puede publicar ni borrar la de otro", async () => {
  await assert.rejects(() => ana.publicar({ id: idAna, ...BD.get("canciones/" + idAna) }, true), /administrador/);
  await adm.publicar({ id: idAna, ...BD.get("canciones/" + idAna) }, true);
  assert.equal(BD.get("canciones/" + idAna).publicada, true); assert.equal(BD.get("canciones/" + idAna).dueno, "a1", "el dueño no cambia");
  await assert.rejects(() => beto.borrar({ id: idAna, dueno: "a1" }), /tus canciones/);
});
await t("cada alumno ve las publicadas y las suyas; el administrador, todas", async () => {
  await beto.guardar({ ...base1, titulo: "De Beto" });
  const deAna = (await ana.canciones()).map((c) => c.titulo).sort(), deBeto = (await beto.canciones()).map((c) => c.titulo).sort(), todas = await adm.canciones();
  assert.deepEqual(deAna, ["Mi canción"]); assert.deepEqual(deBeto, ["De Beto", "Mi canción"]); assert.equal(todas.length, 2);
  assert.deepEqual(await baja.canciones(), [], "una ficha inactiva no ve nada");
});
await t("editar una propia ya publicada la devuelve a «sin publicar»; el administrador la corrige sin cambiarle ni dueño ni estado", async () => {
  const previa = { id: idAna, ...BD.get("canciones/" + idAna) };
  await ana.guardar({ ...base1, titulo: "Editada" }, previa);
  assert.equal(BD.get("canciones/" + idAna).publicada, false); assert.equal(BD.get("canciones/" + idAna).titulo, "Editada"); assert.equal(BD.get("canciones/" + idAna).creada, 200, "la fecha de creación se conserva");
  await adm.publicar({ id: idAna, ...BD.get("canciones/" + idAna) }, true);
  await adm.guardar({ ...base1, titulo: "Corregida" }, { id: idAna, ...BD.get("canciones/" + idAna) });
  const d = BD.get("canciones/" + idAna);
  assert.equal(d.titulo, "Corregida"); assert.equal(d.publicada, true); assert.equal(d.dueno, "a1");
  await assert.rejects(() => beto.guardar(base1, { id: idAna, ...d }), /tus canciones/);
});
await t("el administrador crea una canción propia y queda PRIVADA (nadie publica al guardar); una cuenta inactiva no escribe nada", async () => {
  const r = await adm.guardar(base1); assert.equal(BD.get("canciones/" + r.id).publicada, false); assert.deepEqual(BD.get("canciones/" + r.id).para, []);
  BD.delete("canciones/" + r.id);
  await assert.rejects(() => baja.guardar(base1), /activa/);
});
await t("canciones privadas: el administrador las comparte con personas puntuales; sólo ellas (y el dueño) las ven; no se publican compartidas", async () => {
  const r = await ana.guardar({ ...base1, titulo: "Con derechos" }); const id = r.id, doc0 = () => ({ id, ...BD.get("canciones/" + id) });
  const deBeto = async () => (await beto.canciones()).map((c) => c.titulo).filter((x) => x.startsWith("Con derechos"));
  assert.deepEqual(await deBeto(), [], "al principio sólo la ven su dueña y el administrador");
  await assert.rejects(() => ana.compartir(doc0(), ["b2"]), /administrador/);
  await adm.compartir(doc0(), ["b2", "b2", ""]);
  assert.deepEqual(BD.get("canciones/" + id).para, ["b2"], "sin repetidos ni vacíos"); assert.equal(BD.get("canciones/" + id).publicada, false);
  assert.deepEqual(await deBeto(), ["Con derechos"], "Beto la ve porque se la compartieron");
  assert.deepEqual((await baja.canciones()), [], "una ficha inactiva sigue sin ver nada");
  await assert.rejects(() => adm.publicar(doc0(), true), /dejá de compartirla/);
  await ana.guardar({ ...base1, titulo: "Con derechos 2" }, doc0()); assert.deepEqual(BD.get("canciones/" + id).para, ["b2"], "corregirla no cambia con quién se comparte");
  { const ajena = { ...doc0(), id: "zz", titulo: "Privada del agente", dueno: "agente", publicada: false, para: [] };
    assert.ok(!juntar([ajena], "adm").some((c) => c.titulo === ajena.titulo), "un usuario común no ve la privada de otro");
    assert.ok(juntar([ajena], "adm", true).some((c) => c.titulo === ajena.titulo), "el administrador ve las privadas de otros"); }
  const l = juntar([aCancion0(doc0())].map((c) => ({ ...c })), "b2"); assert.equal(l.at(-1).titulo, "Con derechos 2", "a Beto le aparece en su lista para practicar");
  await adm.compartir(doc0(), []); assert.deepEqual(await deBeto(), [], "sin nadie vuelve a ser privada");
  await ana.borrar({ id, dueno: "a1" });
});
await t("el dueño y el administrador borran; nadie más", async () => {
  await ana.borrar({ id: idAna, dueno: "a1" }); assert.ok(!BD.has("canciones/" + idAna));
});
await t("las digitaciones: las lee cualquiera, las escribe sólo el administrador, y vacío las saca", async () => {
  assert.deepEqual(await ana.digitaciones(), {});
  await assert.rejects(() => ana.guardarDigitacion("esc-mayor-C-R-sube", "1 2 3"), /administrador/);
  await adm.guardarDigitacion("esc-mayor-C-R-sube", "1 2 3 1 2 3 4 5"); await adm.guardarDigitacion("esc-menor-A-R-sube", "2 1 2");
  assert.deepEqual(await ana.digitaciones(), { "esc-mayor-C-R-sube": "1 2 3 1 2 3 4 5", "esc-menor-A-R-sube": "2 1 2" });
  assert.deepEqual(Object.keys(BD.get("contenido/digitaciones")).sort(), ["en", "mapa", "por"]);
  await adm.guardarDigitacion("esc-menor-A-R-sube", "");
  assert.deepEqual(Object.keys(await ana.digitaciones()), ["esc-mayor-C-R-sube"]);
  assert.deepEqual(await baja.digitaciones(), {});
});

// ── Etapa 6: una tarea abre ESE ejercicio ──
const json = { clases: [{ id: "c1", nombre: "Clase 1", titulo: "Escalas", ejercicios: [
  { id: "e0", tipo: "texto", texto: "Practicar con metrónomo" },
  { id: "e1", tipo: "escala", root: "C", escala: "mayor", mano: "der", dir: "sube", fuelle: "abre" },
  { id: "e2", tipo: "cancion", cancion: "cumparsita-a", cancionTitulo: "La Cumparsita", modo: "ritmo" },
  { id: "e3", tipo: "escala", root: "G", escala: "mayor", mano: "izq", dir: "baja", fuelle: "cierra", dedos: ["1", "2"] },
] }] };
await t("la serie de una tarea se llama «tarea-<clase>» y sus ejercicios «tarea-<clase>-<posición>» (la que usa «Mis tareas» para abrirlos)", () => {
  const s = seriesDeTareas(json.clases);
  assert.equal(s.length, 1); assert.equal(s[0].id, "tarea-c1");
  const lista = s[0].armar(ctx, { mano: "R", dir: "sube" });
  assert.deepEqual(lista.map((e) => e.id), ["tarea-c1-1", "tarea-c1-3"], "el texto y la canción no son ejercicios de la guiada; el número es la posición en la clase, no en la lista");
  assert.equal(lista[0].mano, "R"); assert.equal(lista[1].mano, "L"); assert.equal(lista[1].fuelle, "cierra");
});
await t("un ejercicio de tarea con dedos del profesor los lleva, y los del administrador completan el resto", () => {
  const e = seriesDeTareas(json.clases)[0].armar(ctx, {}).find((x) => x.id === "tarea-c1-3");
  const hoy = T.dedosDeEjercicio(e); assert.deepEqual(hoy.slice(0, 3), ["1", "2", ""]);
  const c = T.conDigitacion(e, { [e.id]: "4 4 4 4" }); assert.deepEqual(T.dedosDeEjercicio(c).slice(0, 4), ["1", "2", "4", "4"]);
});

await t("de tarea se ofrecen las que todos los alumnos de la clase pueden abrir: un arreglo compartido con ellos, sí; el que le falta a uno, no", () => {
  const l = [{ id: "s", origen: "sitio" }, { id: "p", publicada: true }, { id: "dos", para: ["a1", "a2"] }, { id: "uno", para: ["a1"] }, { id: "mia", dueno: "prof", para: [] }], ids = (al) => paraLaClase(l, al).map((c) => c.id).join();
  assert.equal(ids(["a1", "a2"]), "s,p,dos"); assert.equal(ids(["a1"]), "s,p,dos,uno"); assert.equal(ids([]), "s,p");
});

await t("v15 la grabación: una lectura dice si hay; el audio se junta en orden; sin grabación o sin cuenta, null", async () => {
  BD.set("canciones/sun/acompanamiento/meta", { tipo: "grabacion", partes: 2, desde: -8, marcas: [0, 0.5, 1], mime: "audio/mp4", dur: 1 });
  BD.set("canciones/sun/acompanamiento/0", { i: 0, datos: "AAA" }); BD.set("canciones/sun/acompanamiento/1", { i: 1, datos: "BBB" });
  const m = await ana.acompanamiento("sun"); assert.equal(m.partes, 2);
  assert.equal(await ana.audioAcompanamiento("sun", m), "AAABBB");
  assert.equal(await ana.acompanamiento("otra"), null); assert.equal(await baja.acompanamiento("sun"), null);
  BD.delete("canciones/sun/acompanamiento/1");
  await assert.rejects(() => ana.audioAcompanamiento("sun", m), /incompleta/);
});

await t("v15 la grabación: si no se pudo preguntar (sin señal, sesión que no llegó) NO es «sin grabación»: devuelve undefined y el hook no lo anota", async () => {
  const roto = D.crearApi({ ...fb, F: { ...fb.F, getDoc: async () => { throw Object.assign(new Error("offline"), { code: "unavailable" }); } } }, { id: "a1", rol: "alumno", activo: true, nombre: "Ana" }, () => 200);
  assert.equal(await roto.acompanamiento("sun"), undefined);
  const src = (await import("node:fs")).readFileSync(new URL("../src/shared/canciones/useAcompanamiento.js", import.meta.url), "utf8");
  assert.ok(/m === undefined\) return/.test(src), "el hook no cachea un fallo como «sin grabación»");
});

console.log(`\n${ok} pasadas, ${mal} fallidas`);
process.exit(mal ? 1 : 0);
