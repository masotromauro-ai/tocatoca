// pruebas/alumno.mjs — la vista del alumno (lanzamiento básico, 6-dic-2026) y los tres roles.
// Parte 1 (sin navegador): shared/roles.js — qué pestañas le tocan a cada vista.
// Parte 2 (con navegador, como humo.mjs): compila la app, entra con un alumno de mentira y comprueba que ve el inicio con sus
//   dos tarjetas, que NO hay menú lateral ni pestañas de más, que un clic lleva a la práctica y que «‹ Inicio» vuelve;
//   y que un administrador sigue viendo la app completa (menú con todas las pestañas). Corre en el chat de Claude.
//   node pruebas/alumno.mjs            todo
//   node pruebas/alumno.mjs --rapido   sólo la parte 1
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { vistaDe, puedeVerTab, tabSegura, salaDe, SALAS_DE, TAB_DE_SALA, FRANJA, SOLO_ADMIN, HABILITABLES, INICIO_ALUMNO, CONSULTA_ALUMNO, VISTAS } from "../src/shared/roles.js";

let pasadas = 0, fallidas = 0;
const ok = (c, t) => { if (c) pasadas++; else { fallidas++; console.log("✖ " + t); } };

// ── Parte 1 ──
ok(vistaDe("admin") === "admin" && vistaDe("docente") === "profesor" && vistaDe("alumno") === "alumno", "vistaDe: un rol, una vista");
ok(vistaDe(undefined) === "alumno" && vistaDe("loquesea") === "alumno" && vistaDe("") === "alumno", "un rol raro o ausente es alumno (lo mínimo)");
ok(VISTAS.length === 3, "son tres vistas: alumno, profesor, admin");
ok(INICIO_ALUMNO.join() === "guiada,cancion", "el corazón del alumno son Práctica guiada y Canciones (C7)");
ok(CONSULTA_ALUMNO.join() === "tareas,colors,circle", "enlaces chicos: Mis tareas, Colores y Quintas (C11, C15)");
const TODAS = ["inicio", "alumnos", "habilitaciones", "profesores", "estadisticas", "codigo", "teoria", "bandoneon", "ejecucion", "guiada", "cancion", "entrenador", "tareas", "organizador", "chord", "prog", "biblioteca", "circle", "colors", "modos"];
const PRACT = TODAS.filter((t) => !SOLO_ADMIN.includes(t));
for (const v of ["profesor", "admin"]) ok(PRACT.every((t) => puedeVerTab(v, t)), `${v} abre todas las pestañas de práctica`);
ok(SOLO_ADMIN.join() === "admin,avanzado,habilitaciones,profesores,estadisticas", "lo exclusivo del administrador: Administración, Avanzado, Habilitaciones, Profesores y Estadísticas");
for (const t of SOLO_ADMIN) ok(puedeVerTab("admin", t) && !puedeVerTab("profesor", t) && !puedeVerTab("alumno", t), `${t}: sólo el administrador`);
ok(tabSegura("profesor", "admin") === "codigo" && tabSegura("profesor", "avanzado") === "codigo" && tabSegura("profesor", "inicio") === "codigo" && tabSegura("alumno", "admin") === "inicio", "un profesor que pide Administración cae en El Código (no tiene «inicio»); un alumno, en su inicio");
ok(SALAS_DE.alumno.length === 0 && SALAS_DE.profesor.join() === "practicar,alumnos" && SALAS_DE.admin.join() === "practicar,alumnos,admin", "salas: alumno ninguna, profesor 2, administrador 3");
ok(salaDe("organizador") === "alumnos" && salaDe("alumnos") === "alumnos" && salaDe("habilitaciones") === "admin" && salaDe("profesores") === "admin" && salaDe("estadisticas") === "admin" && salaDe("admin") === "admin" && salaDe("avanzado") === "admin" && salaDe("codigo") === "practicar" && salaDe("ejecucion") === "practicar", "salaDe ubica cada pestaña");
ok(Object.values(TAB_DE_SALA).every((t) => puedeVerTab("admin", t)) && !FRANJA.alumno && FRANJA.profesor && FRANJA.admin, "franja: profesor y administrador, el alumno no");
const verAl = TODAS.filter((t) => puedeVerTab("alumno", t));
ok(verAl.sort().join() === ["circle", "colors", "guiada", "cancion", "inicio", "tareas"].sort().join(), "el alumno abre sólo inicio, guiada, canciones, tareas, colores y quintas: " + verAl.join());
for (const t of ["codigo", "teoria", "bandoneon", "ejecucion", "organizador", "alumnos", "chord", "prog", "biblioteca", "modos"]) ok(!puedeVerTab("alumno", t), `el alumno NO abre ${t}`);
import * as HAB from "../public/cuenta/habilitaciones.js";
import * as EST from "../public/cuenta/estadisticas.js";
ok(HABILITABLES.join() === HAB.IDS.join(), "las pestañas habilitables de roles.js son las del catálogo de habilitaciones.js");
ok(HAB.IDS.every((id) => !SOLO_ADMIN.includes(id) && id !== "ejecucion"), "nada de lo del administrador es habilitable");
// etapa 3: lo que se le habilita (los ids de las pestañas) se abre; lo demás, no; y nunca lo del administrador
ok(puedeVerTab("alumno", "teoria", { extras: ["teoria"] }) && !puedeVerTab("alumno", "codigo", { extras: ["teoria"] }), "un alumno abre sólo lo que se le habilitó");
ok(puedeVerTab("alumno", "entrenador", { extras: ["entrenador"] }) && !puedeVerTab("alumno", "entrenador", { extras: ["teoria"] }), "el Entrenador se abre si está habilitado (o desde una tarea)");
for (const t of SOLO_ADMIN.concat(["alumnos", "organizador", "ejecucion"])) ok(!puedeVerTab("alumno", t, { extras: [t, "teoria", "bandoneon"] }), `ni habilitándolo a mano el alumno abre ${t}`);
ok(tabSegura("alumno", "modos", { extras: ["modos"] }) === "modos" && tabSegura("alumno", "modos", { extras: [] }) === "inicio", "tabSegura respeta las habilitaciones");
ok(!puedeVerTab("alumno", "entrenador") && puedeVerTab("alumno", "entrenador", { desdeTarea: true }), "el Entrenador sólo se abre desde una tarea");
ok(tabSegura("alumno", "bandoneon") === "inicio" && tabSegura("alumno", "guiada") === "guiada" && tabSegura("admin", "bandoneon") === "bandoneon", "tabSegura manda al inicio lo que no le toca");

if (process.argv.includes("--rapido")) { console.log(`${pasadas} pasadas, ${fallidas} fallidas`); process.exit(fallidas ? 1 : 0); }

// ── Parte 2 ──
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
async function cargarPlaywright() {
  try { return (await import("playwright")).chromium; } catch (e) {}
  const g = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
  return createRequire(path.join(g, "x.js"))("playwright").chromium;
}
// La base de mentira es un mapa en memoria («ruta» → documento) con lo mínimo que usa la app y public/cuenta/habilitaciones-datos.js.
// `semilla` es el estado inicial de cada escenario (qué personas hay, qué tiene habilitado cada una).
const firebaseFalso = (rol, semilla) => `
const usuario = { uid: "prueba", email: "prueba@ejemplo.invalid", emailVerified: true };
const BD = { "usuarios/prueba": { activo: true, rol: "${rol}", nombre: "Prueba", mail: "prueba@ejemplo.invalid" }, ...${JSON.stringify(semilla || {})} };
let n = 0; window.__BD = BD;
export const VERSION = "prueba"; export const firebaseConfig = {}; export const auth = {}; export const db = {};
export const A = { onAuthStateChanged: (_a, cb) => { setTimeout(() => cb(usuario), 0); return () => {}; }, signOut: async () => {} };
const lee = (r) => ({ exists: () => r.ruta in BD, data: () => BD[r.ruta] });
const hijos = (c) => { const pre = c.coleccion + "/"; return Object.keys(BD).filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes("/") && (!c.w || k.slice(pre.length) >= c.w.v)).map((k) => ({ id: k.slice(pre.length), data: () => BD[k] })); };
export const F = {
  doc: (d, ...p) => (d && d.coleccion ? { ruta: d.coleccion + "/auto" + (++n) } : { ruta: p.join("/") }),
  collection: (_d, ...p) => ({ coleccion: p.join("/") }),
  onSnapshot: (ref, ok) => { setTimeout(() => ok(lee(ref)), 0); return () => {}; },
  getDoc: async (r) => lee(r), getDocs: async (c) => ({ docs: hijos(c), forEach(f) { hijos(c).forEach(f); } }),
  setDoc: async (r, v) => { BD[r.ruta] = v; }, updateDoc: async (r, v) => { BD[r.ruta] = { ...(BD[r.ruta] || {}), ...v }; },
  deleteField: () => "__borrar__", increment: (x) => x, documentId: () => "__id__", where: (_c, op, v) => ({ op, v }), query: (c, w) => ({ ...c, w }),
  writeBatch: () => { const ops = []; return {
    set: (r, v) => ops.push(() => { BD[r.ruta] = v; }),
    update: (r, v) => ops.push(() => { const x = { ...(BD[r.ruta] || {}) }; for (const [k, val] of Object.entries(v)) { if (val === "__borrar__") delete x[k]; else x[k] = val; } BD[r.ruta] = x; }),
    commit: async () => ops.forEach((f) => f()) }; },
};
export async function cargarFirebase() { return true; }`;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const servir = (dir) => new Promise((res) => { const s = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(dir, p);
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end("no"); return; }
  r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
}).listen(0, "127.0.0.1", () => res(s)); });

const salida = fs.mkdtempSync(path.join(os.tmpdir(), "alumno-dist-"));
console.log("• compilando…");
try { execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", salida, "--logLevel", "error"], { cwd: raiz, stdio: "inherit" }); }
catch (e) { console.log("✖ vite build falló"); process.exit(1); }
const server = await servir(salida);
const origen = `http://127.0.0.1:${server.address().port}`;
const chromium = await cargarPlaywright();
const nav = await chromium.launch();

async function entrar(rol, semilla) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 800 } });
  await ctx.route("**/*", (ruta) => {
    const u = new URL(ruta.request().url());
    if (u.origin !== origen) return ruta.abort();
    if (u.pathname === "/cuenta/firebase.js") return ruta.fulfill({ contentType: "text/javascript", body: firebaseFalso(rol, semilla) });
    return ruta.continue();
  });
  const pag = await ctx.newPage(); const errores = [];
  pag.on("pageerror", (e) => errores.push(e.message));
  pag.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errores.push(m.text()); });
  await pag.goto(origen, { waitUntil: "load" });
  return { ctx, pag, errores };
}

// El alumno
{
  const { ctx, pag, errores } = await entrar("alumno");
  await pag.waitForSelector(".inicio-tarjeta", { timeout: 15000 }).catch(() => {});
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const t0 = await txt();
  ok((await pag.$$(".inicio-tarjeta")).length === 2, "el alumno ve dos tarjetas grandes");
  ok(/Práctica guiada/.test(t0) && /Canciones/.test(t0), "las tarjetas dicen Práctica guiada y Canciones");
  ok((await pag.$$(".nav-item")).length === 0, "el alumno no tiene menú lateral");
  ok(!(await pag.$(".franja-rol")), "el alumno no tiene franja de rol");
  ok(!(await pag.$('[aria-label="Menú"]')), "el alumno no tiene el botón de menú");
  ok(!/Teoría|Entrenador|Herramientas|Bandoneón|Ejecución|Organizador|El Código/.test(t0.replace(/Práctica guiada/g, "")), "no aparece ninguna pestaña de más: " + t0.slice(0, 160));
  ok(/Mis tareas/.test(t0) && /Colores/.test(t0) && /Quintas/.test(t0), "quedan los tres enlaces chicos");
  // el aviso inicial (sólo de alumnos) tapa la pantalla hasta que se toca «Entendido»
  const entendido = await pag.$('[role="dialog"] button:has-text("Entendido")'); ok(!!entendido, "el aviso inicial sigue apareciendo para el alumno");
  if (entendido) { await entendido.click(); await pag.waitForTimeout(300); }
  if (process.env.CAPTURA) await pag.screenshot({ path: process.env.CAPTURA });   // sólo para mirarla: CAPTURA=/ruta.png node pruebas/alumno.mjs
  await (await pag.$(".inicio-tarjeta")).click(); await pag.waitForTimeout(600);
  ok((await pag.$$(".inicio-tarjeta")).length === 0, "al tocar una tarjeta se va de la pantalla de inicio");
  const salir = await pag.$('[aria-label="Salir de la práctica guiada"]');
  ok(!!salir, "la Práctica guiada abre a pantalla completa con su «✕ Salir»");
  if (salir) { await salir.click(); await pag.waitForTimeout(400); ok((await pag.$$(".inicio-tarjeta")).length === 2, "«✕ Salir» de la práctica vuelve al inicio del alumno, no al Bandoneón"); }
  // un enlace chico (Colores) y el «‹ Inicio» de la barra de arriba
  await (await pag.$('button:has-text("Colores")')).click(); await pag.waitForTimeout(500);
  const volver = await pag.$('[aria-label="Volver al inicio"]');
  ok(!!volver, "dentro de Colores hay un «‹ Inicio»");
  if (volver) { await volver.click(); await pag.waitForTimeout(300); ok((await pag.$$(".inicio-tarjeta")).length === 2, "«‹ Inicio» vuelve a las dos tarjetas"); }
  ok(errores.length === 0, "sin errores en la consola del alumno: " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// Las personas de mentira de cada escenario (etapa 3): Ana es alumna con «Teoría» y «El Código»; Beto, sin profesor o de otro.
const ANA = { rol: "alumno", activo: true, nombre: "Ana" }, VIG = { perfil: "teoria", extras: ["teoria", "codigo"], aprobadoPor: "x", aprobadoEn: 1 };
// El avance de Ana (días de práctica de los últimos días: 35 min esta semana y 13 aciertos de 20) y nada de Beto
const dAn = (n) => EST.diasAtras(EST.hoyLocal(), n);
const DIAS_ANA = {
  ["progreso/a1/dias/" + dAn(0)]: { min: { guiada: 10, cancion: 5 }, ingresos: 1, ej: { "escalas-mayor": { a: 8, f: 2 } }, notas: { 0: { a: 4, f: 0 }, 6: { a: 1, f: 4 } }, en: 1 },
  ["progreso/a1/dias/" + dAn(1)]: { min: { guiada: 20 }, ingresos: 1, ej: { "escalas-mayor": { a: 5, f: 5 } }, notas: { 6: { a: 1, f: 4 } }, en: 1 },
  ["progreso/a2/dias/" + dAn(1)]: { min: { colors: 60 }, ingresos: 1, en: 1 },
};
const SEM_ADMIN = { "usuarios/p1": { rol: "docente", activo: true, nombre: "Mariano" }, "usuarios/a1": { ...ANA, docente: "p1" }, "usuarios/a2": { rol: "alumno", activo: true, nombre: "Beto" },
  "habilitaciones/a1": { ...VIG, pedido: { perfil: "personalizado", extras: ["teoria", "codigo", "entrenador"], por: "p1", en: 2, estado: "pendiente" } }, ...DIAS_ANA };
const SEM_PROF = { "usuarios/a1": { ...ANA, docente: "prueba" }, "usuarios/a2": { rol: "alumno", activo: true, nombre: "Beto", docente: "otro" }, "habilitaciones/a1": VIG, ...DIAS_ANA };
// Profesor y administrador: la app completa, más su franja
for (const rol of ["admin", "docente"]) {
  const { ctx, pag, errores } = await entrar(rol, rol === "admin" ? SEM_ADMIN : SEM_PROF);
  await pag.waitForSelector(".nav-item", { timeout: 15000 }).catch(() => {});
  const n = (await pag.$$(".nav-item")).length;
  ok(n >= 14, `${rol} sigue viendo todas las pestañas (${n})`);
  ok((await pag.$$(".inicio-tarjeta")).length === 0, `${rol} no pasa por el inicio del alumno`);
  const franja = await pag.$(".franja-rol");
  ok(!!franja, `${rol} tiene su franja`);
  const f = franja ? (await franja.innerText()).replace(/\s+/g, " ") : "";
  if (rol === "admin") ok(/ADMINISTRADOR/i.test(f) && /Practicar/.test(f) && /Mis alumnos/.test(f) && /Administración/.test(f), "la franja del administrador ofrece Practicar, Mis alumnos y Administración: " + f);
  else ok(/PROFESOR/i.test(f) && /Practicar/.test(f) && /Mis alumnos/.test(f) && !/Administración/.test(f), "la franja del profesor ofrece Practicar y Mis alumnos, y NO Administración: " + f);
  const sala = async (et) => { const b = await pag.$(`.franja-rol button:has-text("${et}")`); if (b) { await b.click(); await pag.waitForTimeout(400); } return !!b; };
  if (rol === "admin") {
    await sala("Administración");
    if (process.env.CAPTURA_ADMIN) await pag.screenshot({ path: process.env.CAPTURA_ADMIN });   // sólo para mirarla
    const t = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
    ok((await pag.$$(".puerta-admin")).length === 6, "Administración tiene seis puertas (Cuentas, Habilitaciones, Profesores, Estadísticas, Alumnos y clases, Avanzado)");
    ok(/1 por aprobar/.test(t), "la puerta de Habilitaciones avisa que hay un pedido por aprobar: " + t.slice(0, 200));
    ok(/Cuentas/i.test(t) && /Avanzado/i.test(t) && /Próximamente/i.test(t) && /etapa 5/i.test(t), "Administración dice lo que todavía no está (edición de contenido)");
    ok((await pag.$$(".nav-item")).length === 0, "en Administración no está el menú de la práctica");
    const cuentas = await pag.$('a.puerta-admin[href="/usuarios.html"]'); ok(!!cuentas, "la puerta «Cuentas» lleva a usuarios.html");
    await (await pag.$('button.puerta-admin:has-text("Avanzado")')).click(); await pag.waitForTimeout(400);
    ok((await pag.$$(".item-avanzado")).length === 5, "Avanzado lista sus cinco renglones");
    await (await pag.$('.item-avanzado:has-text("Ejecución")')).click(); await pag.waitForTimeout(600);
    ok((await pag.$$(".item-avanzado")).length === 0, "un renglón de Avanzado lleva a su pestaña");
    await (await pag.$('[aria-label="Salir de la ejecución"]')).click(); await pag.waitForTimeout(400);
    ok((await pag.$$(".nav-item")).length >= 14, "«✕ Salir» de Ejecución vuelve a la app de siempre");
    await sala("Administración"); await sala("Practicar"); await pag.waitForTimeout(300);
    ok((await pag.$$(".nav-item")).length >= 14 && !(await pag.$$(".puerta-admin")).length, "«Practicar» de la franja vuelve a la práctica");
  } else {
    await sala("Mis alumnos"); await pag.waitForSelector(".fila-alumno", { timeout: 5000 }).catch(() => {});
    const filas = await pag.$$(".fila-alumno"); const tf = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
    ok(filas.length === 1 && /Ana/.test(tf) && !/Beto/.test(tf), "«Mis alumnos» del profesor lista sólo a SUS alumnos: " + tf.slice(0, 160));
    await pag.click('button:has-text("Clases y tareas")'); await pag.waitForTimeout(400);
    ok((await pag.evaluate(() => document.body.innerText)).length > 80, "«Clases y tareas» abre el Organizador de siempre");
    await pag.click('button:has-text("Herramientas")'); await pag.waitForSelector(".fila-alumno");
    await (await pag.$(".fila-alumno")).click(); await pag.waitForSelector(".interruptor");
    ok((await pag.$$('.interruptor[aria-checked="true"]')).length === 2, "la ficha de Ana marca lo que tiene (Teoría y El Código)");
    await pag.click('.interruptor[aria-label="Entrenador"]');
    const boton = await pag.$(".guardar-habilitacion"); ok(/Proponer/.test(await boton.innerText()), "el profesor no «guarda»: PROPONE al administrador");
    await boton.click(); await pag.waitForTimeout(500);
    const bd = await pag.evaluate(() => window.__BD["habilitaciones/a1"]);
    ok(bd.pedido && bd.pedido.estado === "pendiente" && bd.pedido.por === "prueba" && bd.extras.join() === "teoria,codigo", "queda un pedido pendiente y lo vigente NO cambia");
    ok(/Pedido enviado/.test(await pag.evaluate(() => document.body.innerText)), "la ficha le dice que quedó pendiente de aprobación");
    ok(Object.keys(await pag.evaluate(() => window.__BD)).filter((k) => k.startsWith("habilitaciones/a1/registro/")).length === 1, "el pedido deja su línea en el registro");
  }
  ok(errores.length === 0, `sin errores en la consola de ${rol}: ` + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// ── Etapa 3: el administrador aprueba, asigna, habilita y mira como el alumno; el alumno ve sólo lo vigente ──
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const BD = () => pag.evaluate(() => window.__BD);
  await pag.click('.franja-rol button:has-text("Administración")'); await pag.waitForSelector(".puerta-admin");
  await pag.click('button.puerta-admin:has(span:text-is("Habilitaciones"))'); await pag.waitForSelector(".pedido", { timeout: 5000 }).catch(() => {});
  let t = await txt();
  ok((await pag.$$(".pedido")).length === 1 && /Ana/.test(t) && /lo pide Mariano/.test(t) && /Suma Entrenador/.test(t), "el administrador ve el pedido: quién lo pide, para quién y qué suma: " + t.slice(0, 220));
  ok(/Sin profesor asignado/.test(t) && /Beto/.test(t), "y lo vigente por profesor (Beto, sin profesor)");
  await pag.click('.pedido button:has-text("Rechazar")'); await pag.fill('input[aria-label="Nota para el profesor"]', "Todavía no");
  await pag.click('button:has-text("Confirmar rechazo")'); await pag.waitForTimeout(500);
  let d = (await BD())["habilitaciones/a1"];
  ok(d.pedido.estado === "rechazado" && d.pedido.nota === "Todavía no" && d.extras.join() === "teoria,codigo", "rechazar deja la nota y NO cambia lo vigente");
  ok((await pag.$$(".pedido")).length === 0, "el pedido rechazado sale de la lista de pendientes");
  // el profesor vuelve a pedir (como lo haría su pantalla) y el administrador aprueba
  await pag.evaluate(() => { window.__BD["habilitaciones/a1"] = { ...window.__BD["habilitaciones/a1"], pedido: { perfil: "personalizado", extras: ["teoria", "codigo", "entrenador"], por: "p1", en: 3, estado: "pendiente" } }; });
  await pag.click('.franja-rol button:has-text("Administración")'); await pag.waitForSelector(".puerta-admin");
  await pag.click('button.puerta-admin:has(span:text-is("Habilitaciones"))'); await pag.waitForSelector(".pedido");
  await pag.click('.pedido button:has-text("Aprobar")'); await pag.waitForTimeout(500);
  d = (await BD())["habilitaciones/a1"];
  ok(d.extras.join() === "teoria,codigo,entrenador" && !d.pedido && d.aprobadoPor === "prueba", "aprobar lo pasa a vigente, saca el pedido y deja quién aprobó");
  ok(Object.keys(await BD()).filter((k) => k.startsWith("habilitaciones/a1/registro/")).length === 2, "y deja su línea en el registro (la del rechazo y la de la aprobación)");
  await pag.click('button:has-text("Historial")'); await pag.waitForSelector(".historial");
  ok(/Aprobó/.test(await txt()), "el historial muestra la aprobación");
  // asignar profesor
  await pag.click('.franja-rol button:has-text("Administración")'); await pag.waitForSelector(".puerta-admin");
  await pag.click('button.puerta-admin:has(span:text-is("Profesores"))'); await pag.waitForSelector(".fila-profesor");
  await pag.selectOption('select[aria-label="Profesor de Beto"]', "p1"); await pag.waitForTimeout(500);
  ok((await BD())["usuarios/a2"].docente === "p1" && (await BD())["usuarios/a2"].nombre === "Beto", "el administrador le asigna profesor a Beto (sin pisar su ficha)");
  // habilitar directo desde «Mis alumnos» y ver como el alumno
  await pag.click('.franja-rol button:has-text("Mis alumnos")'); await pag.waitForSelector(".fila-alumno");
  await pag.click('.fila-alumno:has-text("Beto")'); await pag.waitForSelector(".interruptor");
  await pag.click('.perfil-boton:has-text("Con teoría")'); await pag.click('.interruptor[aria-label="Modos"]');
  ok(/Suma Teoría, El Código, Modos/.test(await txt()), "la ficha resume lo que se va a sumar");
  ok(/Guardar/.test(await (await pag.$(".guardar-habilitacion")).innerText()), "el administrador «Guarda»: no pide permiso");
  await pag.click(".guardar-habilitacion"); await pag.waitForTimeout(500);
  d = (await BD())["habilitaciones/a2"];
  ok(d && d.extras.join() === "teoria,codigo,modos" && d.aprobadoPor === "prueba" && !d.pedido, "habilitar directo deja lo vigente al instante");
  await pag.click(".ver-como"); await pag.waitForSelector(".inicio-tarjeta");
  t = await txt();
  ok(!!(await pag.$(".banner-ver-como")) && /Beto/.test(t), "«Ver como este alumno» pone la franja de aviso con su nombre");
  ok((await pag.$$(".inicio-tarjeta")).length === 2 && (await pag.$$(".inicio-extra")).length === 3 && /Teoría/.test(t) && /Modos/.test(t) && !/Entrenador/.test(t), "ve las dos tarjetas y SUS tres herramientas habilitadas: " + t.slice(0, 200));
  ok(!(await pag.$(".franja-rol")) && (await pag.$$(".nav-item")).length === 0, "mirando como alumno no hay franja de rol ni menú");
  await pag.click('.inicio-extra:has-text("Modos")'); await pag.waitForTimeout(500);
  ok(!!(await pag.$('[aria-label="Volver al inicio"]')), "una herramienta habilitada abre y tiene su «‹ Inicio»");
  await pag.click('button:has-text("Salir de esta vista")'); await pag.waitForSelector(".franja-rol");
  ok(!(await pag.$(".banner-ver-como")) && /Mis alumnos/.test(await txt()), "«Salir de esta vista» vuelve a la sala de alumnos");
  ok(errores.length === 0, "sin errores en la consola del administrador (etapa 3): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// ── Etapa 4: estadísticas. El administrador ve a todos; el profesor, sólo a los suyos; nada se escribe ──
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const antes = await pag.evaluate(() => JSON.stringify(window.__BD));
  await pag.click('.franja-rol button:has-text("Administración")'); await pag.waitForSelector(".puerta-admin");
  await pag.click('button.puerta-admin:has(span:text-is("Estadísticas"))'); await pag.waitForSelector(".fila-avance", { timeout: 5000 }).catch(() => {});
  let t = await txt();
  ok((await pag.$$(".fila-avance")).length === 2, "el administrador ve a los dos alumnos en el tablero: " + t.slice(0, 200));
  ok(/1 de 2/.test(t) && /practicaron esta semana/.test(t) || /2 de 2/.test(t), "el tablero cuenta cuántos practicaron esta semana");
  const primera = (await (await pag.$(".fila-avance")).innerText()).replace(/\s+/g, " ");
  ok(/Beto/.test(primera) && /60 min esta semana/.test(primera), "por defecto va primero el que más practicó (Beto, 60 min): " + primera);
  await pag.click('.fila-avance:has(b:text-is("Ana"))'); await pag.waitForSelector(".avance-alumno");
  t = await txt();
  ok(/Ana/.test(t) && /35/.test(t) && /65 %/.test(t) && /13 de 20 respuestas/.test(t), "el detalle de Ana: 35 minutos y 65 % de aciertos (13 de 20): " + t.slice(0, 260));
  ok(/Práctica guiada/.test(t) && /Canciones/.test(t) && /Le cuestan: Fa♯/.test(t), "dice qué usa y qué nota le cuesta (Fa♯)");
  ok(/escalas mayor/.test(t), "y qué ejercicio le da más errores");
  await pag.click('button:has-text("Volver a la lista")'); await pag.waitForSelector(".fila-avance");
  ok((await pag.$$(".fila-avance")).length === 2, "«Volver a la lista» vuelve al tablero");
  ok((await pag.evaluate(() => JSON.stringify(window.__BD))) === antes, "mirar estadísticas no escribe nada en la base");
  ok(errores.length === 0, "sin errores en la consola del administrador (estadísticas): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
{
  const { ctx, pag, errores } = await entrar("docente", SEM_PROF);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  await pag.click('.franja-rol button:has-text("Mis alumnos")'); await pag.waitForSelector(".fila-alumno");
  await pag.click('button:has-text("Avance")'); await pag.waitForSelector(".fila-avance", { timeout: 5000 }).catch(() => {});
  const t = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  ok((await pag.$$(".fila-avance")).length === 1 && /Ana/.test(t) && !/Beto/.test(t), "el profesor ve el avance sólo de SUS alumnos (Ana, no Beto): " + t.slice(0, 200));
  ok(/Avance de tus alumnos/.test(t) && /Sólo ves a tus alumnos/.test(t), "y el tablero se lo dice");
  ok(errores.length === 0, "sin errores en la consola del profesor (avance): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// Los botones grandes del administrador: ver el sitio como alumno y como profesor (vista previa)
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const BD = () => pag.evaluate(() => JSON.stringify(window.__BD));
  ok((await pag.$$(".franja-rol .ver-como-rol-alumno, .franja-rol .ver-como-rol-profesor")).length === 2, "la franja del administrador lleva los dos botones «Ver el sitio como…»");
  await pag.click('.franja-rol button:has-text("Administración")'); await pag.waitForSelector(".puerta-admin");
  ok((await pag.$$(".ver-como-rol-alumno")).length === 2 && /Ver el sitio como alumno/.test(await txt()) && /Ver el sitio como profesor/.test(await txt()), "y la Administración los muestra GRANDES arriba de todo");
  // como alumno
  await pag.click('h2 ~ div .ver-como-rol-alumno'); await pag.waitForSelector(".inicio-tarjeta");
  let t = await txt();
  ok(!!(await pag.$(".banner-ver-como")) && /un alumno \(Básico\)/.test(t) && (await pag.$$(".inicio-tarjeta")).length === 2 && (await pag.$$(".inicio-extra")).length === 0, "como alumno: franja de aviso, dos tarjetas y ninguna herramienta extra (perfil Básico)");
  ok(!(await pag.$(".franja-rol")) && (await pag.$$(".nav-item")).length === 0, "sin franja de rol ni menú: es la pantalla del alumno");
  await pag.click('.perfil-previa:has-text("Completo")'); await pag.waitForTimeout(300);
  ok((await pag.$$(".inicio-extra")).length === 8, "elegir «Completo» en la franja muestra las 8 herramientas habilitables");
  await pag.click('.perfil-previa:has-text("Con teoría")'); await pag.waitForTimeout(300);
  ok((await pag.$$(".inicio-extra")).length === 2, "«Con teoría» muestra Teoría y El Código");
  await pag.click('button:has-text("Salir de esta vista")'); await pag.waitForSelector(".puerta-admin");
  ok(!(await pag.$(".banner-ver-como")), "«Salir de esta vista» vuelve a la Administración");
  // como profesor
  await pag.click('h2 ~ div .ver-como-rol-profesor'); await pag.waitForSelector(".nav-item");
  const fr = (await (await pag.$(".franja-rol")).innerText()).replace(/\s+/g, " ");
  ok(/PROFESOR/i.test(fr) && /Practicar/.test(fr) && /Mis alumnos/.test(fr) && !/Administración/.test(fr) && !/Ver el sitio/.test(fr), "como profesor: franja verde con Practicar y Mis alumnos, sin Administración: " + fr);
  ok(/un profesor/.test(await txt()) && /nada se guarda/.test(await txt()), "el aviso dice que es una vista previa");
  await pag.click('.franja-rol button:has-text("Mis alumnos")'); await pag.waitForSelector(".fila-alumno");
  const antes = await BD();
  await (await pag.$(".fila-alumno")).click(); await pag.waitForSelector(".interruptor");
  await pag.click('.interruptor[aria-label="Modos"]');
  ok(/Proponer al administrador/.test(await (await pag.$(".guardar-habilitacion")).innerText()), "la ficha se ve como la ve un profesor («Proponer al administrador»)");
  await pag.click(".guardar-habilitacion"); await pag.waitForTimeout(400);
  ok(/vista previa/i.test(await txt()) && (await BD()) === antes, "pero en la vista previa NO se guarda nada en la base");
  await pag.click('button:has-text("Salir de esta vista")'); await pag.waitForSelector(".puerta-admin");
  ok(!!(await pag.$('.franja-rol button:has-text("Administración")')), "al salir vuelve la franja del administrador");
  ok(errores.length === 0, "sin errores en la consola (ver como): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// Un alumno con herramientas habilitadas: las ve, y no ve las demás
{
  const { ctx, pag, errores } = await entrar("alumno", { "habilitaciones/prueba": { perfil: "personalizado", extras: ["teoria", "modos"], aprobadoPor: "x", aprobadoEn: 1, pedido: { perfil: "completo", extras: ["teoria", "modos", "codigo", "entrenador"], por: "p1", en: 2, estado: "pendiente" } } });
  await pag.waitForSelector(".inicio-extra", { timeout: 15000 }).catch(() => {});
  const entendido = await pag.$('[role="dialog"] button:has-text("Entendido")'); if (entendido) { await entendido.click(); await pag.waitForTimeout(300); }
  const t = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  ok((await pag.$$(".inicio-extra")).length === 2 && /Más herramientas/i.test(t) && /Teoría/.test(t) && /Modos/.test(t), "el alumno ve sus dos herramientas habilitadas bajo «Más herramientas»: " + (await pag.$$(".inicio-extra")).length + " · " + t.slice(0, 220));
  ok(!/Entrenador|El Código/.test(t.replace(/Práctica guiada/g, "")), "y NO ve lo que su profesor pidió pero el administrador no aprobó todavía");
  ok((await pag.$$(".nav-item")).length === 0 && !(await pag.$(".franja-rol")), "sigue sin menú ni franja");
  await pag.click('.inicio-extra:has-text("Teoría")'); await pag.waitForTimeout(500);
  ok(!!(await pag.$('[aria-label="Volver al inicio"]')) && (await pag.$$(".inicio-tarjeta")).length === 0, "abre la herramienta habilitada");
  ok(errores.length === 0, "sin errores en la consola del alumno con extras: " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
await nav.close(); server.close();
console.log(`${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
