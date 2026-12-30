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
import { vistaDe, puedeVerTab, tabSegura, salaDe, SALAS_DE, TAB_DE_SALA, ENTRADA, FRANJA, SOLO_ADMIN, HABILITABLES, INICIO_ALUMNO, CONSULTA_ALUMNO, VISTAS, MODOS_ENTRENADOR, modosDelEntrenador, grupoDeModo } from "../src/shared/roles.js";

let pasadas = 0, fallidas = 0;
const ok = (c, t) => { if (c) pasadas++; else { fallidas++; console.log("✖ " + t); } };

// ── Parte 1 ──
ok(vistaDe("admin") === "admin" && vistaDe("docente") === "profesor" && vistaDe("alumno") === "alumno", "vistaDe: un rol, una vista");
ok(vistaDe(undefined) === "alumno" && vistaDe("loquesea") === "alumno" && vistaDe("") === "alumno", "un rol raro o ausente es alumno (lo mínimo)");
ok(VISTAS.length === 3, "son tres vistas: alumno, profesor, admin");
ok(INICIO_ALUMNO.join() === "guiada,cancion", "el corazón del alumno son Práctica guiada y Canciones (C7)");
ok(CONSULTA_ALUMNO.join() === "mensajes,tareas,calibrar,colors,circle", "y siempre: Mensajes, Mis tareas, Calibrar, Colores y Quintas (C11, C15, calib-6)");
const TODAS = ["inicio", "alumnos", "habilitaciones", "profesores", "estadisticas", "codigo", "teoria", "bandoneon", "ejecucion", "guiada", "cancion", "entrenador", "tareas", "clases", "chord", "prog", "biblioteca", "circle", "colors", "modos", "mensajes"];
const PRACT = TODAS.filter((t) => !SOLO_ADMIN.includes(t));
for (const v of ["profesor", "admin"]) ok(PRACT.every((t) => puedeVerTab(v, t)), `${v} abre todas las pestañas de práctica`);
ok(puedeVerTab("profesor", "afinador") && puedeVerTab("admin", "afinador") && !puedeVerTab("alumno", "afinador", { extras: ["afinador", "bandoneon"] }) && !HABILITABLES.includes("afinador"), "afinacion-2: «Afinar lengüetas» es de profesor y administrador; el alumno no la abre ni habilitada (no es una herramienta habilitable)");
ok(SOLO_ADMIN.join() === "admin,avanzado,habilitaciones,profesores,estadisticas,contenido,niveles,desarrollo,manual", "lo exclusivo del administrador: Administración, Avanzado, Habilitaciones, Profesores, Estadísticas, Contenido, Niveles, Desarrollo y Manual");
for (const t of SOLO_ADMIN) ok(puedeVerTab("admin", t) && !puedeVerTab("profesor", t) && !puedeVerTab("alumno", t), `${t}: sólo el administrador`);
ok(["admin", "avanzado"].every((t) => tabSegura("profesor", t) === "inicio" && tabSegura("alumno", t) === "inicio"), "quien pide lo que no le toca cae en el inicio, que es uno para todos (interfaz-1)");
ok(SALAS_DE.alumno.length === 0 && SALAS_DE.profesor.join() === "alumnos,mensajes,practicar" && SALAS_DE.admin.join() === "alumnos,mensajes,practicar,admin" && ENTRADA.alumno === "inicio" && ENTRADA.profesor === "alumnos" && ENTRADA.admin === "codigo", "salas: alumno ninguna, profesor 3, administrador 4; el alumno entra a practicar, el profesor a sus alumnos y el administrador al menú");
ok(salaDe("clases") === "alumnos" && salaDe("alumnos") === "alumnos" && salaDe("habilitaciones") === "admin" && salaDe("profesores") === "admin" && salaDe("estadisticas") === "admin" && salaDe("admin") === "admin" && salaDe("avanzado") === "admin" && salaDe("codigo") === "practicar" && salaDe("ejecucion") === "practicar", "salaDe ubica cada pestaña");
ok(Object.values(TAB_DE_SALA).every((t) => puedeVerTab("admin", t)) && !FRANJA.alumno && FRANJA.profesor && FRANJA.admin, "franja: profesor y administrador, el alumno no");
const verAl = TODAS.filter((t) => puedeVerTab("alumno", t));
ok(verAl.sort().join() === ["circle", "colors", "guiada", "cancion", "inicio", "tareas", "mensajes"].sort().join(), "el alumno abre sólo inicio, guiada, canciones, mensajes, tareas, colores y quintas: " + verAl.join());
for (const t of ["codigo", "teoria", "bandoneon", "ejecucion", "clases", "alumnos", "chord", "prog", "biblioteca", "modos"]) ok(!puedeVerTab("alumno", t), `el alumno NO abre ${t}`);
import * as HAB from "../public/cuenta/habilitaciones.js";
import * as EST from "../public/cuenta/estadisticas.js";
ok(HABILITABLES.join() === HAB.IDS.join(), "las pestañas habilitables de roles.js son las del catálogo de habilitaciones.js");
ok(HAB.IDS.every((id) => !SOLO_ADMIN.includes(id) && id !== "ejecucion"), "nada de lo del administrador es habilitable");
// etapa 3: lo que se le habilita (los ids de las pestañas) se abre; lo demás, no; y nunca lo del administrador
ok(puedeVerTab("alumno", "teoria", { extras: ["teoria"] }) && !puedeVerTab("alumno", "codigo", { extras: ["teoria"] }), "un alumno abre sólo lo que se le habilitó");
ok(puedeVerTab("alumno", "entrenador", { extras: ["entrenador"] }) && !puedeVerTab("alumno", "entrenador", { extras: ["teoria"] }), "el Entrenador se abre si está habilitado (o desde una tarea)");
for (const t of SOLO_ADMIN.concat(["alumnos", "clases", "ejecucion"])) ok(!puedeVerTab("alumno", t, { extras: [t, "teoria", "bandoneon"] }), `ni habilitándolo a mano el alumno abre ${t}`);
ok(tabSegura("alumno", "modos", { extras: ["modos"] }) === "modos" && tabSegura("alumno", "modos", { extras: [] }) === "inicio", "tabSegura respeta las habilitaciones");
ok(!puedeVerTab("alumno", "entrenador") && puedeVerTab("alumno", "entrenador", { desdeTarea: true }), "el Entrenador sólo se abre desde una tarea");
// etapa 7: el Entrenador modo por modo
ok(MODOS_ENTRENADOR.join() === HAB.MODOS.join(), "los modos del Entrenador de roles.js son los de habilitaciones.js");
ok(puedeVerTab("alumno", "entrenador", { extras: ["entrenador:escalas"] }) && !puedeVerTab("alumno", "entrenador", { extras: ["teoria"] }), "con un solo modo habilitado, el Entrenador se abre");
ok(modosDelEntrenador("admin") === null && modosDelEntrenador("profesor", []) === null && modosDelEntrenador("alumno", ["entrenador"]) === null, "profesor, administrador y el Entrenador entero ven todos los modos");
ok(modosDelEntrenador("alumno", ["entrenador:acordes", "entrenador:forma"]).join() === "forma,acordes" && modosDelEntrenador("alumno", []).join() === "", "el alumno ve los modos que se le habilitaron");
ok(modosDelEntrenador("alumno", [], "escala").join() === "escalas" && modosDelEntrenador("alumno", [], "acorde").join() === "acordes" && modosDelEntrenador("alumno", ["entrenador:acordes"], "acorde").join() === "acordes" && modosDelEntrenador("alumno", ["entrenador:forma"], "escala").join() === "forma,escalas", "desde una tarea, sólo el modo de la tarea (más lo que ya tenga)");
ok(["camino", "escalas"].every((m) => grupoDeModo(m) === "escalas") && ["arpegio", "voz", "construir", "armonizar", "acordes"].every((m) => grupoDeModo(m) === "acordes") && grupoDeModo("lineas") === "lineas", "los modos de adentro pertenecen a su grupo");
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
const escuchas = new Set();
const hijos = (c) => { const pre = c.coleccion + "/"; return Object.keys(BD).filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes("/") && (!c.w || (c.w.c === "__id__" ? k.slice(pre.length) >= c.w.v : (c.w.op === "array-contains" ? (BD[k][c.w.c] || []).includes(c.w.v) : BD[k][c.w.c] === c.w.v)))).map((k) => ({ id: k.slice(pre.length), data: () => BD[k] })); };
export const F = {
  doc: (d, ...p) => (d && d.coleccion ? { ruta: d.coleccion + "/auto" + (++n), id: "auto" + n } : { ruta: p.join("/"), id: p[p.length - 1] }),
  collection: (_d, ...p) => ({ coleccion: p.join("/") }),
  onSnapshot: (ref, ok) => { const f = () => ok(ref.coleccion ? { docs: hijos(ref) } : lee(ref)); if (ref.coleccion || ref.ruta.startsWith("usuarios/")) escuchas.add(f); setTimeout(f, 0); return () => escuchas.delete(f); }, orderBy: () => null, limit: () => null,
  getDoc: async (r) => lee(r), getDocs: async (c) => ({ docs: hijos(c), forEach(f) { hijos(c).forEach(f); } }),
  setDoc: async (r, v, o) => { if (o && o.merge) { const a = BD[r.ruta] || {}, n = { ...a, ...v }; if (v.mapa) { n.mapa = { ...(a.mapa || {}) }; for (const [k, x] of Object.entries(v.mapa)) { if (x === "__borrar__") delete n.mapa[k]; else n.mapa[k] = x; } } if (v.hechas) n.hechas = { ...(a.hechas || {}), ...v.hechas }; BD[r.ruta] = n; } else BD[r.ruta] = v; }, deleteDoc: async (r) => { delete BD[r.ruta]; }, updateDoc: async (r, v) => { BD[r.ruta] = { ...(BD[r.ruta] || {}), ...v }; },
  deleteField: () => "__borrar__", increment: (x) => x, documentId: () => "__id__", where: (c, op, v) => ({ c, op, v }), query: (c, ...ws) => ({ ...c, w: ws.find(Boolean) }),
  writeBatch: () => { const ops = []; return {
    set: (r, v) => ops.push(() => { BD[r.ruta] = v; }),
    update: (r, v) => ops.push(() => { const x = { ...(BD[r.ruta] || {}) }; for (const [k, val] of Object.entries(v)) { if (val === "__borrar__") delete x[k]; else x[k] = val; } BD[r.ruta] = x; }),
    commit: async () => { ops.forEach((f) => f()); escuchas.forEach((f) => f()); } }; },
};
for (const k of ["setDoc", "updateDoc"]) { const g = F[k]; F[k] = async (r, ...x) => { await g(r, ...x); if (r.ruta.startsWith("usuarios/")) escuchas.forEach((f) => f()); }; }   // escribir una ficha avisa a quien la escucha, como la base de verdad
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

async function entrar(rol, semilla, ruta = "") {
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
  await pag.goto(origen + ruta, { waitUntil: "load" });
  return { ctx, pag, errores };
}
// interfaz-1: ir a una sala del equipo, a la página de una persona (y su solapa), o a una pestaña de la práctica
const sala = async (pag, id) => { await pag.click(`[data-sala-nav="${id}"]`); await pag.waitForTimeout(250); };
const persona = async (pag, id, solapa = "herramientas") => {
  await sala(pag, "alumnos"); if (!(await pag.$('[data-alumno="' + id + '"]'))) { const v = await pag.$("[data-volver-lista]"); if (v) await v.click(); else { const s = await pag.$('[data-solapa="alumnos"]'); if (s) await s.click(); } }
  await pag.click(`[data-alumno="${id}"]`); await pag.waitForSelector("[data-persona]"); await pag.click(`[data-solapa="${solapa}"]`);
  await pag.waitForSelector(solapa === "herramientas" ? "[data-lista-accesos]" : solapa === "resumen" ? ".avance-alumno" : "[data-persona-hilo]", { timeout: 8000 });
};
const pestana = async (pag, nombre) => { await sala(pag, "practicar"); await pag.locator(".nav-item", { hasText: nombre }).first().dispatchEvent("click"); };

// El alumno
{
  const { ctx, pag, errores } = await entrar("alumno");
  await pag.waitForSelector(".inicio-tarjeta", { timeout: 15000 }).catch(() => {});
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const t0 = await txt();
  ok((await pag.$$(".inicio-tarjeta")).length === 2 && !!(await pag.$("[data-practicar]")), "el alumno ve lo justo: el botón de practicar y Canciones");
  ok(/Practicar/.test(t0) && /Canciones/.test(t0) && /Explorar/.test(t0), "dicen Practicar, Canciones y Explorar: " + t0.slice(0, 200));
  ok((await pag.$$(".nav-item")).length === 0, "el alumno no tiene menú lateral");
  ok(!(await pag.$(".franja-rol")), "el alumno no tiene franja de rol");
  ok(!(await pag.$('[aria-label="Menú"]')), "el alumno no tiene el botón de menú");
  ok(!/Teoría|Entrenador|Herramientas|Bandoneón|Ejecución|Organizador|El Código/.test(t0.replace(/Práctica guiada|Calibrar mi bandoneón|Teclado, colores[^.]*\./g, "")), "no aparece ninguna pestaña de más: " + t0.slice(0, 160));
  ok(/Mensajes/.test(t0) && /Mis tareas/.test(t0) && /Calibrar/.test(t0) && !/Colores|Quintas/.test(t0), "los accesos chicos son Mensajes, Mis tareas y Calibrar; Colores y Quintas están en Explorar");
  // el aviso inicial (sólo de alumnos) tapa la pantalla hasta que se toca «Entendido»
  const entendido = await pag.$('[role="dialog"] button:has-text("Entendido")'); ok(!!entendido, "el aviso inicial sigue apareciendo para el alumno");
  if (entendido) { await entendido.click(); await pag.waitForTimeout(300); }
  ok(/Hola,/.test(t0) && !!(await pag.$("[data-cuenta-alumno]")) && !/Tu docente ve tu avance/.test(t0), "InicioAlumno-3: saluda, y la cuenta es un botón redondo arriba (sin botones flotando abajo)");
  await pag.click('[data-cuenta-alumno] button[aria-expanded]');
  ok(/acompañe tu avance/.test(await txt()) && !!(await pag.$('[data-cuenta-alumno] [role="dialog"] button:has-text("Salir")')), "el botón abre su cuenta: el aviso de que se guarda su avance y Salir");
  await pag.click('[data-cuenta-alumno] button[aria-expanded]');
  if (process.env.CAPTURA) await pag.screenshot({ path: process.env.CAPTURA });   // sólo para mirarla: CAPTURA=/ruta.png node pruebas/alumno.mjs
  await pag.click("[data-practicar]"); await pag.waitForSelector('[data-btn][data-estado="pide"]', { timeout: 8000 }).catch(() => {});
  ok(!!(await pag.$('[data-btn][data-estado="pide"]')), "interfaz-1: UN toque en Practicar y ya hay un botón encendido esperando");
  ok((await pag.$$(".inicio-tarjeta")).length === 0, "al tocar una tarjeta se va de la pantalla de inicio");
  const salir = await pag.$('[aria-label="Salir de la práctica guiada"]');
  ok(!!salir, "la Práctica guiada abre a pantalla completa con su «✕ Salir»");
  if (salir) { await salir.click(); await pag.waitForTimeout(400); ok((await pag.$$(".inicio-tarjeta")).length === 2 && /Seguís con/.test(await txt()), "«✕ Salir» de la práctica vuelve al inicio del alumno, que ahora ofrece seguir donde quedó"); }
  // un enlace chico (Colores) y el «‹ Inicio» de la barra de arriba
  // explicaciones-1 (26-dic-2026): la «i» al lado de cada botón
  { const foto = async (k) => { if (process.env.CAPTURA_EXPLICA) await pag.screenshot({ path: `${process.env.CAPTURA_EXPLICA}-${k}.png` }); };
    await foto("inicio"); await pag.click('[data-explica="cancion"]'); await pag.waitForSelector("[data-explica-tarjeta]"); await foto("tarjeta");
    ok(/Canciones/.test(await pag.innerText("[data-explica-tarjeta]")) && /Para empezar/.test(await pag.innerText("[data-explica-tarjeta]")) && !!(await pag.$("[data-inicio]")), "la «i» de Canciones explica qué es, sin salir del inicio");
    await pag.keyboard.press("Escape"); ok(!(await pag.$("[data-explica-tarjeta]")) && await pag.evaluate(() => document.activeElement.getAttribute("data-explica")) === "cancion", "Escape la cierra y el foco vuelve a la «i»");
    const m = await pag.$$eval("[data-explica]", (l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height, r.right]; }));
    ok(m.length === 6 && m.every(([w, h, x]) => w >= 36 && h >= 40 && x <= 390) && !(await pag.$("button button")), "una por botón (6), se puede tocar con el dedo, y ningún botón adentro de otro");
    await pag.click('[data-explica="explorar"]'); await pag.click("[data-explica-abrir]"); await pag.waitForSelector("[data-explorar]"); await foto("explorar"); ok(!(await pag.$("[data-explica-tarjeta]")), "«Abrir» lleva a la sección");
    await pag.click('[aria-label="Volver al inicio"]'); await pag.waitForSelector("[data-inicio]"); }
  await pag.click('[data-ir="explorar"]'); await pag.waitForSelector("[data-explorar]");
  ok((await pag.$$(".inicio-extra")).length >= 2 && !!(await pag.$("[data-faltan]")), "Explorar ofrece lo que tiene para entender la música, y dice qué más se le puede sumar");
  await pag.click('.inicio-extra:has-text("Colores")'); await pag.waitForTimeout(500);
  const volver = await pag.$('[aria-label="Volver a Explorar"]');
  ok(!!volver, "dentro de Colores hay un «‹ Explorar»");
  if (volver) { await volver.click(); await pag.waitForSelector("[data-explorar]"); await pag.click('[aria-label="Volver al inicio"]'); await pag.waitForTimeout(300); ok((await pag.$$(".inicio-tarjeta")).length === 2, "y de ahí «‹ Inicio» vuelve al principio"); }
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
const SEM_PROF = { "usuarios/a1": { ...ANA, docente: "prueba" }, "usuarios/a2": { rol: "alumno", activo: true, nombre: "Beto", docente: "otro" }, "habilitaciones/a1": VIG, ...DIAS_ANA,
  // niveles-1 (v17): el profesor de prueba tiene LÍMITE (Teoría y El Código): lo que pase de ahí lo propone; sin límite, habilitaría directo
  "habilitaciones/prueba": { perfil: "personalizado", extras: ["teoria", "codigo"], aprobadoPor: "x", aprobadoEn: 1 } };
// Profesor y administrador: la app completa, más su franja
for (const rol of ["admin", "docente"]) {
  const { ctx, pag, errores } = await entrar(rol, rol === "admin" ? SEM_ADMIN : SEM_PROF);
  await pag.waitForSelector(rol === "admin" ? ".nav-item" : "[data-alumno]", { timeout: 15000, state: "attached" }).catch(() => {});
  if (rol === "admin") ok((await pag.$$(".nav-item")).length >= 14 && !(await pag.$("[data-alumno]")) && /El Código/.test(await pag.evaluate(() => document.querySelector("header").innerText)), "el administrador entra al menú de la práctica, en El Código");
  else ok(!!(await pag.$("[data-alumno]")) && !(await pag.$(".nav-item")), "el profesor entra directo a sus alumnos, sin el menú de la práctica");
  const f = (await pag.$$eval(".franja-rol [data-sala-nav]", (l) => l.map((e) => e.getAttribute("data-sala-nav")))).join();
  ok(f === SALAS_DE[rol === "admin" ? "admin" : "profesor"].join(), `la navegación de ${rol}: ` + f);
  { const y = await pag.evaluate(() => { const r = document.querySelector(".franja-rol").getBoundingClientRect(); return [r.bottom, r.height, document.documentElement.scrollWidth]; });
    ok(Math.abs(y[0] - 800) < 2 && y[1] < 80 && y[2] <= 390, "en el teléfono va abajo, en una fila, y nada se sale de costado: " + y.join(" · ")); }
  await sala(pag, "practicar"); await pag.waitForSelector(".nav-item", { state: "attached" });
  const n = (await pag.$$(".nav-item")).length;
  if (rol === "admin") ok(n >= 14, `admin sigue viendo todas las pestañas (${n})`);
  if (rol === "admin") ok((await pag.$$(".nav-item .en-desarrollo")).length >= 9 && !(await pag.$('.nav-item:has-text("Canciones") .en-desarrollo')) && !!(await pag.$(".leyenda-desarrollo")), "pestanas-1: lo de Mariano se ve marcado «en desarrollo» (●), Canciones no; con su leyenda");
  else ok(n >= 6 && !(await pag.$('.nav-item:has-text("Modos")')) && !!(await pag.$('.nav-item:has-text("Teoría")')), `el profesor con límite (Teoría y El Código) no ve las herramientas que no puede dar (${n} pestañas)`);
  if (rol === "admin") {
    await sala(pag, "admin"); await pag.waitForSelector(".puerta-admin", { timeout: 8000 }); await pag.waitForTimeout(400);
    ok((await pag.$$("[data-explica]")).length === 8, "cada puerta de Administración tiene su explicación");
    if (process.env.CAPTURA_ADMIN) await pag.screenshot({ path: process.env.CAPTURA_ADMIN });   // sólo para mirarla
    const t = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
    ok((await pag.$$(".puerta-admin")).length === 8, "Administración tiene ocho puertas (Manual, Cuentas, Niveles, Habilitaciones, Estadísticas, Contenido, Desarrollo, Avanzado); las personas van en su sala");
    ok(/1 por aprobar/.test(t), "la puerta de Habilitaciones avisa que hay un pedido por aprobar: " + t.slice(0, 200));
    ok(/Cuentas/i.test(t) && /Avanzado/i.test(t) && /Contenido/i.test(t) && !/Próximamente/i.test(t), "Administración ya no deja nada «próximamente»: está el Contenido");
    ok((await pag.$$(".nav-item")).length === 0, "en Administración no está el menú de la práctica");
    const cuentas = await pag.$('a.puerta-admin[href="/usuarios.html"]'); ok(!!cuentas, "la puerta «Cuentas» lleva a usuarios.html");
    await pag.click('button.puerta-admin:has(span:text-is("Manual"))'); await pag.waitForSelector("[data-manual-todo]");
    ok((await pag.$$("[data-manual]")).length === 10 && /practica con un solo toque/.test(await pag.innerText('[data-manual="idea"]')) && !(await pag.isVisible('[data-manual="lista"] ol')), "el Manual abre con la idea y el resto se abre de a una parte");
    await pag.click('[data-manual="partes"] summary'); ok((await pag.$$("[data-manual-parte]")).length === 17 && await pag.isVisible('[data-manual-parte="cancion"]'), "y dice para qué sirve cada parte de la app");
    await pag.click('[data-manual="instalar"] summary'); const enl = await pag.$$eval("[data-instalar] a", (l) => l.map((a) => a.href)), msj = await pag.innerText('[data-mensaje="apple"]');
    ok(enl.length === 4 && enl.filter((u) => /\.apk$/.test(u)).length === 2 && enl.some((u) => /\/alumno\.html$/.test(u)) && enl.some((u) => /\/administrador\.html$/.test(u)), "el Manual trae los pasos y los enlaces para instalar en Android, iPhone y iPad");
    await pag.evaluate(() => { window.__copiado = ""; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (x) => { window.__copiado = x; } } }); });
    if (process.env.CAPTURA_MANUAL) await pag.screenshot({ path: process.env.CAPTURA_MANUAL, fullPage: true });
    await pag.click('[data-copiar="apple"]'); await pag.waitForSelector('[data-copiar="apple"]:has-text("Copiado")');
    const cop = await pag.evaluate(() => window.__copiado); ok(cop === msj.trim() && /https?:\/\/\S+\/registro\.html/.test(cop) && /https?:\/\/\S+\/alumno\.html/.test(cop) && /5\. /.test(cop) && !/administrador/.test(cop), "y el mensaje para el alumno se copia entero, con sus enlaces: " + cop);
    await pag.click('[data-manual="lista"] summary'); await pag.click('[data-manual-ir="niveles"]'); await pag.waitForSelector("[data-lista-accesos]"); ok(true, "cada parte lleva a donde se hace");
    await sala(pag, "admin"); await pag.waitForSelector(".puerta-admin");
    await (await pag.$('button.puerta-admin:has-text("Lo técnico")')).click(); await pag.waitForTimeout(400);
    ok((await pag.$$(".item-avanzado")).length === 5, "Avanzado lista sus cinco renglones");
    await (await pag.$('.item-avanzado:has-text("Ejecución")')).click(); await pag.waitForTimeout(600);
    ok((await pag.$$(".item-avanzado")).length === 0, "un renglón de Avanzado lleva a su pestaña");
    await (await pag.$('[aria-label="Salir de la ejecución"]')).click(); await pag.waitForTimeout(400);
    ok((await pag.$$(".nav-item")).length >= 14, "«✕ Salir» de Ejecución vuelve a la app de siempre");
    await sala(pag, "admin"); await sala(pag, "practicar"); await pag.waitForTimeout(300);
    ok((await pag.$$(".nav-item")).length >= 14 && !(await pag.$$(".puerta-admin")).length, "«Practicar» de la franja vuelve a la práctica");
  } else {
    await sala(pag, "alumnos"); await pag.waitForSelector('[data-ultima]:has-text("min")', { timeout: 5000 }).catch(() => {});
    const filas = await pag.$$(".fila-alumno"); const tf = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
    ok(filas.length === 1 && /Ana/.test(tf) && !/Beto/.test(tf), "«Mis alumnos» del profesor lista sólo a SUS alumnos: " + tf.slice(0, 160));
    ok(/35 min esta semana/.test(tf) && /Practicaron esta semana: 1 de 1/.test(tf), "la tarjeta dice de un vistazo cuánto practicó: " + tf.slice(0, 220));
    await persona(pag, "a1", "resumen"); await pag.waitForSelector(".propuestas-alumno", { timeout: 5000 }).catch(() => {});
    ok(/Qué proponerle/.test(await pag.innerText(".propuestas-alumno")) && !!(await pag.$(".avance-alumno")), "la página de Ana abre en cómo viene: qué proponerle y su avance");
    await persona(pag, "a1", "conversacion"); ok(!!(await pag.waitForSelector("[data-persona-hilo] [data-hilo-texto]", { timeout: 5000 }).catch(() => null)), "su conversación está en la misma página");
    // «Clases y tareas» (23-dic-2026): se arma y se asigna sobre la base, sin archivos
    const base = () => pag.evaluate(() => window.__BD), losDe = async () => Object.entries(await base()).filter(([k]) => /^clases\//.test(k)).map(([, v]) => v);
    await pag.click("[data-volver-lista]"); await pag.click('[data-solapa="clases"]'); await pag.waitForSelector("[data-nueva-clase]", { timeout: 8000 });
    ok(!/json|Netlify|Vercel|usuarios\.json|Hz/i.test(await pag.innerText("[data-clases]")), "«Clases y tareas» no habla de archivos ni de servidores");
    await pag.click("[data-nueva-clase]"); await pag.click("[data-agregar-ejercicio]"); await pag.click("[data-guardar-ejercicio]");
    ok(!(await pag.$('[data-para="a2"]')), "el profesor asigna sólo a SUS alumnos"); await pag.click('[data-para="a1"]');
    await pag.fill("[data-clases] label input", "Do mayor"); await pag.press("[data-clases] label input", "Enter"); await pag.waitForTimeout(200);
    const cl = (await losDe())[0];
    ok(cl && cl.nombre === "Do mayor" && cl.docente === "prueba" && cl.alumnos.join() === "a1" && cl.ejercicios.length === 1 && cl.ejercicios[0].ruta.length === 8 && !("ac" in cl.ejercicios[0]), "la clase queda en la base con su nombre, su alumno y el camino de la escala: " + JSON.stringify(cl).slice(0, 200));
    await pag.click('button:has-text("▶ Probar")'); await pag.waitForSelector("[data-guiada]"); await pag.waitForFunction(() => /Escala mayor de Do/.test(document.body.innerText), null, { timeout: 5000 });
    ok(true, "«Probar» abre el ejercicio como lo ve el alumno");
    await pag.click('[aria-label="Salir de la práctica guiada"]'); await pag.waitForSelector("[data-clases]", { timeout: 5000 });
    ok(/Do mayor/.test(await pag.innerText("[data-clases]")) && !!(await pag.$('[data-para="a1"]')), "al salir se vuelve a esa misma clase, abierta");
    await pag.click('button:has-text("Borrar la clase")'); await pag.click('button:has-text("¿Borrar esta clase?")'); await pag.waitForTimeout(200);
    ok((await losDe()).length === 0, "borrar pide confirmar y la saca de la base");
    await pag.click('[data-solapa="alumnos"]'); await persona(pag, "a1");
    ok(await pag.getAttribute('[data-tilde="teoria"]', "aria-checked") === "true" && await pag.getAttribute('[data-tilde="codigo"]', "aria-checked") === "true" && await pag.getAttribute('[data-tilde="modos"]', "aria-checked") === "false" && (await pag.$$('[data-nota]:has-text("Agregado a este alumno")')).length === 2, "la ficha de Ana tilda lo que tiene (Teoría y El Código) y dice que se lo agregaron a ella");
    await pag.click('[data-tilde="entrenador"]'); await pag.waitForTimeout(300);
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
  await sala(pag, "admin"); await pag.waitForSelector(".puerta-admin");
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
  await sala(pag, "admin"); await pag.waitForSelector(".puerta-admin");
  await pag.click('button.puerta-admin:has(span:text-is("Habilitaciones"))'); await pag.waitForSelector(".pedido");
  await pag.click('.pedido button:has-text("Aprobar")'); await pag.waitForTimeout(500);
  d = (await BD())["habilitaciones/a1"];
  ok(d.extras.join() === "teoria,codigo,entrenador" && !d.pedido && d.aprobadoPor === "prueba", "aprobar lo pasa a vigente, saca el pedido y deja quién aprobó");
  ok(Object.keys(await BD()).filter((k) => k.startsWith("habilitaciones/a1/registro/")).length === 2, "y deja su línea en el registro (la del rechazo y la de la aprobación)");
  await pag.click('button:has-text("Historial")'); await pag.waitForSelector(".historial");
  ok(/Aprobó/.test(await txt()), "el historial muestra la aprobación");
  // asignar profesor
  await persona(pag, "a2"); await pag.waitForSelector(".fila-profesor");
  await pag.selectOption('select[aria-label="Profesor de Beto"]', "p1"); await pag.waitForTimeout(500);
  ok((await BD())["usuarios/a2"].docente === "p1" && (await BD())["usuarios/a2"].nombre === "Beto", "el administrador le asigna profesor a Beto (sin pisar su ficha)");
  // habilitar directo desde «Mis alumnos» y ver como el alumno
  await persona(pag, "a2");
  for (const x of ["teoria", "codigo", "modos"]) await pag.click(`[data-tilde="${x}"]`);
  ok(/Suma: El Código, Teoría, Modos|Suma: Teoría, El Código, Modos/.test(await txt()), "la ficha resume lo que se va a sumar");
  ok(/Guardar/.test(await (await pag.$(".guardar-habilitacion")).innerText()), "el administrador «Guarda»: no pide permiso");
  await pag.click(".guardar-habilitacion"); await pag.waitForTimeout(500);
  d = (await BD())["habilitaciones/a2"];
  ok(d && d.extras.join() === "teoria,codigo,modos" && d.aprobadoPor === "prueba" && !d.pedido, "habilitar directo deja lo vigente al instante");
  // etapa 7: el Entrenador modo por modo en la ficha
  {
    const E = (id) => pag.getAttribute(`[data-tilde="${id}"]`, "aria-checked");
    await pag.click('[data-abrir="entrenador"]'); ok((await pag.$$('[data-tilde^="entrenador:"]')).length === 6, "el Entrenador se abre y ofrece sus seis modos");
    await pag.click('[data-tilde="entrenador:escalas"]');
    ok(await E("entrenador:escalas") === "true" && await E("entrenador:acordes") === "false" && await E("entrenador") === "mixed" && /Suma: Entrenador · Escalas/.test(await txt()), "se tilda un solo modo y el resumen lo nombra");
    await pag.click('[data-tilde="entrenador"]');
    ok(await E("entrenador") === "true" && await E("entrenador:acordes") === "true", "tildar el Entrenador tilda sus seis modos");
    await pag.click('[data-tilde="entrenador:escalas"]');
    ok(await E("entrenador") === "mixed" && await E("entrenador:acordes") === "true", "destildar uno deja los otros cinco");
    await pag.click('button:has-text("Descartar")'); ok(await E("entrenador") === "false" && await pag.isDisabled(".guardar-habilitacion"), "«Descartar» vuelve a lo guardado");
  }
  await pag.click(".ver-como"); await pag.waitForSelector(".inicio-tarjeta");
  t = await txt();
  ok(!!(await pag.$(".banner-ver-como")) && /Beto/.test(t), "«Ver como este alumno» pone la franja de aviso con su nombre");
  ok((await pag.$$(".inicio-tarjeta")).length === 2, "ve el inicio del alumno");
  await pag.click('[data-ir="explorar"]'); await pag.waitForSelector("[data-explorar]"); t = (await pag.$$eval(".inicio-extra", (l) => l.map((e) => e.innerText).join("|"))).replace(/\s+/g, " ");
  ok(/Teoría/.test(t) && /Modos/.test(t) && /El Código/.test(t) && !/Entrenador/.test(t), "y en Explorar, SUS herramientas habilitadas: " + t.slice(0, 200));
  ok(!(await pag.$(".franja-rol")) && (await pag.$$(".nav-item")).length === 0, "mirando como alumno no hay franja de rol ni menú");
  await pag.click('.inicio-extra:has-text("Modos")'); await pag.waitForTimeout(500);
  ok(!!(await pag.$('[aria-label="Volver a Explorar"]')), "una herramienta habilitada abre y tiene su «‹ Explorar»");
  await pag.click('button:has-text("Salir de esta vista")'); await pag.waitForSelector(".franja-rol");
  ok(!(await pag.$(".banner-ver-como")) && /Personas/.test(await txt()), "«Salir de esta vista» vuelve a la sala de alumnos");
  ok(errores.length === 0, "sin errores en la consola del administrador (etapa 3): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// ── Etapa 4: estadísticas. El administrador ve a todos; el profesor, sólo a los suyos; nada se escribe ──
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const antes = await pag.evaluate(() => JSON.stringify(window.__BD));
  await sala(pag, "admin"); await pag.waitForSelector(".puerta-admin");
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
  await pag.click("[data-instalar-app] summary"); const inst = await pag.innerText("[data-instalar-app]");
  ok(/Copiar el mensaje para Android/.test(inst) && /abre con tu cuenta de profesor/.test(inst) && !/abre como administrador/.test(inst), "el profesor también ve cómo se instala, con el mensaje para sus alumnos");
  if (process.env.CAPTURA_PROFE) await pag.screenshot({ path: process.env.CAPTURA_PROFE });
  await persona(pag, "a1", "resumen");
  const t = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  ok(/13 de 20 respuestas/.test(t) && /Le cuestan: Fa♯/.test(t) && !/Beto/.test(t), "el profesor ve el avance de su alumna en la página de ella: " + t.slice(0, 260));
  // interfaz-1: el profesor le escribe a la administración (la conversación lleva SU uid y ningún docente)
  await sala(pag, "mensajes"); await pag.click('[data-conversacion="prueba"]'); await pag.waitForSelector("[data-hilo-texto]");
  await pag.fill("[data-hilo-texto]", "¿Me habilitás Teoría?"); await pag.click("[data-hilo-enviar]"); await pag.waitForSelector('[data-mensaje="mio"]');
  const ch = await pag.evaluate(() => window.__BD["chats/prueba"]);
  ok(ch && ch.alumno === "prueba" && ch.docente === "" && ch.ultimoDe === "prueba", "el profesor conversa con la administración: " + JSON.stringify(ch));
  ok(errores.length === 0, "sin errores en la consola del profesor (avance): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// ── Etapa 5: contenido editable. El administrador revisa y publica; el alumno carga las suyas (sin publicar) ──
const NOTAS_T = [{ t: 0, d: 1, midi: 62 }, { t: 1, d: 1, midi: 64 }];
const cancionBD = (extra) => ({ titulo: "X", autor: "", credito: "", tonalidad: "", tempo: 80, compas: [4, 4], mano: "R", notas: NOTAS_T, publicada: false, dueno: "a1", duenoNombre: "Ana", creada: 1, editada: 1, ...extra });
const SEM_CONT = { "canciones/pend": cancionBD({ titulo: "De Ana" }), "canciones/pub": cancionBD({ titulo: "Publicada", publicada: true, dueno: "otro", duenoNombre: "Otro" }),
  "canciones/mia": cancionBD({ titulo: "Mía vieja", dueno: "prueba", duenoNombre: "Prueba" }), "canciones/ajena": cancionBD({ titulo: "Ajena oculta", dueno: "b2" }) };
{
  const { ctx, pag, errores } = await entrar("admin", { ...SEM_ADMIN, ...SEM_CONT });
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const BD = () => pag.evaluate(() => window.__BD);
  await sala(pag, "admin"); await pag.waitForSelector(".puerta-admin");
  await pag.click('button.puerta-admin:has(span:text-is("Contenido"))'); await pag.waitForSelector(".fila-contenido", { timeout: 5000 }).catch(() => {});
  let t = await txt();
  ok(/Privadas y compartidas \(3\)/i.test(t) && /De Ana/.test(t) && /🔒 privada/.test(t) && /Publicadas desde la base \(1\)/i.test(t) && /La Cumparsita/.test(t), "Contenido separa lo privado o compartido, lo publicado y lo que trae el sitio: " + t.slice(0, 260));
  ok((await pag.$$(".fila-contenido")).length === 4, "y lista las cuatro de la base (el administrador las ve todas)");
  pag.once("dialog", (d) => d.accept()); await pag.click('.fila-contenido:has-text("De Ana") button:has-text("Publicar para TODOS")'); await pag.waitForTimeout(500);
  ok((await BD())["canciones/pend"].publicada === true && (await BD())["canciones/pend"].dueno === "a1", "publicar deja la canción publicada sin cambiarle el dueño");
  // una nueva
  await pag.click('button:has-text("Nueva canción")'); await pag.waitForSelector(".editor-cancion");
  ok(/Queda PRIVADA/.test(await txt()), "el editor dice que lo del administrador queda PRIVADO (nadie publica al guardar)");
  await pag.fill('input[aria-label="Título"]', "Prueba de editor"); await pag.fill('textarea[aria-label="Las notas"]', "Re4:1 Fa#4:1@2 R:1 Sol4:2");
  ok(await pag.$eval("[data-guardar-cancion]", (b) => b.disabled) && (await pag.$('.editor-cancion a[href="/condiciones.html"]')), "no se guarda sin declarar el derecho a usar la obra"); await pag.check("[data-derecho]");
  await pag.waitForSelector('[data-guardar-cancion]:not([disabled])'); ok(/4 notas|3 notas/.test(await txt()), "la vista previa cuenta las notas");
  await pag.fill('textarea[aria-label="Las notas"]', "Re4:1 Xx9");
  ok(await pag.$eval("[data-guardar-cancion]", (b) => b.disabled) && /no se entiende/.test(await txt()), "con una pieza que no se entiende no deja guardar y dice cuál");
  await pag.fill('textarea[aria-label="Las notas"]', "Re4:1 Fa#4:1@2 R:1 Sol4:2");
  await pag.click("[data-guardar-cancion]"); await pag.waitForSelector(".fila-contenido", { timeout: 5000 });
  const nueva = Object.entries(await BD()).find(([k, v]) => k.startsWith("canciones/auto") && v.titulo === "Prueba de editor");
  ok(!!nueva && nueva[1].publicada === false && Array.isArray(nueva[1].para) && nueva[1].para.length === 0 && nueva[1].dueno === "prueba" && nueva[1].notas.length === 3 && nueva[1].notas[1].dedo === "2", "queda guardada PRIVADA, con su dueño y el dedo de la nota");
  // compartirla con una persona puntual
  await pag.click('.fila-contenido:has-text("Prueba de editor") button[aria-label^="Quién ve"]'); await pag.waitForSelector('[aria-label="Quién ve la canción"] input[type=checkbox]', { timeout: 5000 });
  await pag.locator('[aria-label="Quién ve la canción"] input[type=checkbox]').first().check();
  await pag.click("[data-guardar-comp]"); await pag.waitForTimeout(600);
  const comp = Object.entries(await BD()).find(([k, v]) => k.startsWith("canciones/auto") && v.titulo === "Prueba de editor")[1];
  ok(comp.para.length === 1 && comp.publicada === false, "«Quién la ve» la comparte con una persona y sigue sin publicar: " + JSON.stringify(comp.para));
  ok(/compartida con 1/.test(await txt()) && !(await pag.$('.fila-contenido:has-text("Prueba de editor") button:has-text("Publicar para TODOS")')), "la fila dice con cuántas se comparte y una compartida no ofrece publicarla a todos");
  // digitaciones: la lista muestra lo que hay
  await pag.evaluate(() => { window.__BD["contenido/digitaciones"] = { mapa: { "esc-mayor-C-R-sube": "1 2 3" }, por: "prueba", en: 1 }; });
  await sala(pag, "admin"); await pag.waitForSelector(".puerta-admin");
  await pag.click('button.puerta-admin:has(span:text-is("Contenido"))'); await pag.waitForSelector(".contenido-admin");
  await pag.waitForTimeout(400);
  ok(/Digitaciones de la Práctica guiada \(1\)/i.test(await txt()) && /esc-mayor-C-R-sube/.test(await txt()), "las digitaciones cargadas se ven en Contenido");
  await pag.click('button:has-text("Quitar")'); await pag.waitForTimeout(500);
  ok(!(await BD())["contenido/digitaciones"].mapa["esc-mayor-C-R-sube"], "y se pueden quitar");
  ok(errores.length === 0, "sin errores en la consola del administrador (contenido): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
{
  const { ctx, pag, errores } = await entrar("alumno", SEM_CONT);
  await pag.waitForSelector(".inicio-tarjeta", { timeout: 15000 });
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const BD = () => pag.evaluate(() => window.__BD);
  const entendido = await pag.$('[role="dialog"] button:has-text("Entendido")'); if (entendido) await entendido.click();
  await pag.click('.inicio-tarjeta:has-text("Canciones")'); await pag.waitForSelector("[data-cancion]");
  // mandos-3: el nombre de la canción, arriba, se toca para cambiarla
  const menuCanciones = async () => { await pag.click("[data-elegir-cancion]"); await pag.waitForSelector('[role="dialog"][aria-label="Elegir una canción"]'); };
  await menuCanciones();
  let t = await txt();
  ok(/Publicada/.test(t) && /Mía vieja/.test(t) && /tuya, sin publicar/.test(t) && !/Ajena oculta/.test(t) && !/De Ana/.test(t), "el alumno ve las del sitio, las publicadas y las suyas; no la sin publicar de otro: " + t.slice(0, 240));
  ok((await pag.$$('button[aria-label^="Corregir"]')).length === 1, "sólo puede corregir la suya");
  await pag.click('button:has-text("Cargar una canción mía")'); await pag.waitForSelector(".editor-cancion");
  ok(/sólo vos y los administradores/.test(await txt()), "el editor le dice quién la ve hasta que el administrador la comparta o la publique");
  await pag.fill('input[aria-label="Título"]', "Mi primera"); await pag.fill('textarea[aria-label="Las notas"]', "Do4:1@1 Re4:1@2 Mi4:2@3"); await pag.check("[data-derecho]");
  await pag.click("[data-guardar-cancion]"); await pag.waitForSelector('[data-cuenta-notas]:has-text("Mi primera")', { timeout: 5000 });
  const mia = Object.entries(await BD()).find(([k, v]) => k.startsWith("canciones/auto") && v.titulo === "Mi primera");
  ok(!!mia && mia[1].publicada === false && mia[1].dueno === "prueba" && mia[1].duenoNombre === "Prueba", "queda a su nombre y SIN publicar, y la canción nueva queda elegida para practicarla");
  // una canción por tandas: el selector de partes aparece y recorta lo que se practica
  await menuCanciones(); await pag.click('button:has-text("Cargar una canción mía")'); await pag.waitForSelector(".editor-cancion");
  await pag.fill('input[aria-label="Título"]', "Con tandas"); await pag.fill('textarea[aria-label="Las notas"]', "[Estrofa_1] Do4:1 Re4:1 [Estribillo] Mi4:1 Re4:1 Do4:2"); await pag.check("[data-derecho]");
  
  await pag.click("[data-guardar-cancion]"); await pag.waitForSelector('[data-cuenta-notas]:has-text("Con tandas")', { timeout: 5000 });
  const tandas = Object.entries(await BD()).find(([k, v]) => k.startsWith("canciones/auto") && v.titulo === "Con tandas");
  ok(!!tandas && tandas[1].partes.length === 2 && tandas[1].partes[1].nombre === "Estribillo" && tandas[1].partes[1].t === 2, "las partes se guardan con su nombre y dónde empiezan");
  await pag.click("[data-que-toco]"); await pag.waitForSelector('[role="group"][aria-label="Parte de la canción"]');
  ok(/0 de 5/.test(await txt()), "al principio se practica la canción entera (5 notas)");
  await pag.click('[data-parte="1"]'); await pag.waitForTimeout(300);
  ok(/0 de 3/.test(await txt()) && /Estribillo/.test(await pag.innerText("[data-que-toco]")) && !(await pag.$("[data-hoja]")), "elegir «Estribillo» deja sólo sus 3 notas");
  await pag.click("[data-que-toco]"); await pag.click('[data-parte="-1"]'); await pag.waitForTimeout(300);
  ok(/0 de 5/.test(await txt()), "«Toda» vuelve a la canción entera");
  // partitura-1: abrir una MusicXML de MuseScore llena el editor, y se practica a dos manos
  await menuCanciones(); await pag.click('button:has-text("Cargar una canción mía")'); await pag.waitForSelector("[data-partitura]");
  const foto = async (k) => { if (process.env.FOTOS) await pag.screenshot({ path: `${process.env.FOTOS}/${k}.png` }); };
  const nx = (p, o, d, st, x = "") => `<note>${x}<pitch><step>${p}</step><octave>${o}</octave></pitch><duration>${d}</duration><staff>${st}</staff></note>`, compas = (n, q, x = "") => `<measure number="${n}">${x}${nx(q, 4, 2, 1)}${nx("A", 4, 2, 1)}<backup><duration>4</duration></backup>${nx("G", 2, 2, 2)}${nx("B", 2, 2, 2)}${nx("D", 3, 2, 2, "<chord/>")}</measure>`;
  const mx = `<?xml version="1.0"?><score-partwise><work><work-title>Mi arreglo</work-title></work><part-list><score-part id="P1"><part-name>Bandoneón</part-name></score-part></part-list><part id="P1">${compas(1, "G", "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves></attributes>")}${compas(2, "B")}</part></score-partwise>`;
  const elegir = (name, t) => pag.setInputFiles('[data-partitura] input[type="file"]', { name, mimeType: "application/octet-stream", buffer: Buffer.from(t) });
  await elegir("tango.pdf", "%PDF-1.7"); await pag.waitForSelector('[data-partitura] [role="alert"]'); ok(/PDF es una imagen/.test(await txt()), "un PDF no se abre, y dice qué hace falta"); await foto("partitura-pdf");
  await elegir("arreglo.musicxml", mx); await pag.waitForSelector("#ap-manos"); ok(await pag.inputValue("#ec-titulo") === "Mi arreglo" && await pag.inputValue("#ec-mano") === "dos" && await pag.inputValue("#ec-texto") === "Sol4:2 La4:2 Si4:2 La4:2" && /2 compases, 10 notas/.test(await txt()), "la partitura llena el título y las dos manos"); await foto("partitura");
  await pag.selectOption("#ap-desde", "2"); ok(await pag.inputValue("#ec-texto") === "Si4:2 La4:2", "se puede traer un tramo"); await pag.selectOption("#ap-desde", "1");
  await pag.selectOption("#ap-oct", "2"); ok(await pag.isVisible("[data-no-tocable]"), "avisa lo que no se puede tocar"); await foto("partitura-no"); await pag.selectOption("#ap-oct", "0"); ok(!(await pag.$("[data-no-tocable]")), "y deja de avisar al corregirlo");
  ok(await pag.evaluate(() => { const e = document.querySelector(".editor-cancion"); return e.scrollWidth <= e.clientWidth + 1; }), "entra en el ancho del teléfono");
  await pag.check("[data-derecho]"); await pag.click("[data-guardar-cancion]"); await pag.waitForSelector('[data-cuenta-notas]:has-text("Mi arreglo")', { timeout: 5000 });
  const arr = Object.entries(await BD()).find(([k, v]) => k.startsWith("canciones/auto") && v.titulo === "Mi arreglo"); ok(!!arr && arr[1].izq.length === 6 && arr[1].notas.length === 4 && arr[1].publicada === false, "queda guardada a dos manos, y privada");
  ok(errores.length === 0, "sin errores en la consola del alumno (canciones): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// El administrador carga los dedos de un ejercicio desde la Práctica guiada; el profesor no ve el botón
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  await pestana(pag, "Práctica guiada"); await pag.waitForSelector("[data-guiada]");
  await pag.click('button:has-text("✎ Dedos")'); await pag.waitForSelector('[aria-label="Dedos del ejercicio"]');
  await pag.fill('textarea[aria-label="Dedos"]', "1 2 3 1 2 3 4 5"); await pag.click('[aria-label="Dedos del ejercicio"] button:has-text("Guardar")'); await pag.waitForTimeout(600);
  const dig = await pag.evaluate(() => window.__BD["contenido/digitaciones"]);
  ok(dig && Object.values(dig.mapa).join() === "1 2 3 1 2 3 4 5" && dig.por === "prueba" && Object.keys(dig.mapa)[0].startsWith("esc-mayor-"), "los dedos quedan guardados por el id del ejercicio: " + JSON.stringify(dig));
  await pag.fill('textarea[aria-label="Dedos"]', "1 2 9"); ok(/No se entiende: 9/.test(await pag.evaluate(() => document.body.innerText)), "un dedo que no existe se avisa antes de guardar");
  await pag.click('[aria-label="Dedos del ejercicio"] button[aria-label="Cerrar"]'); await pag.click('button:has-text("Empezar")'); await pag.waitForSelector('[data-btn][data-estado="pide"]');
  ok(/dedo 1/.test(await pag.evaluate(() => document.body.innerHTML)), "y el primer botón pedido muestra su dedo");
  ok(errores.length === 0, "sin errores en la consola (dedos): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
{
  const { ctx, pag } = await entrar("docente", SEM_PROF);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  await pestana(pag, "Práctica guiada"); await pag.waitForSelector("[data-guiada]");
  ok(!(await pag.$('button:has-text("✎ Dedos")')), "el profesor no ve «✎ Dedos» (las digitaciones las carga el administrador)");
  // Al terminar un ejercicio, la lista (o las opciones) se ve sin el cartel del resultado encima (23-dic-2026)
  await pag.click('button:has-text("Empezar")');
  for (let i = 0; i < 40 && !(await pag.$('button:has-text("Otra vez")')); i++) { const b = await pag.$('[data-btn][data-estado="pide"]'); if (b) { await b.dispatchEvent("pointerdown", { pointerId: 1 }); await b.dispatchEvent("pointerup", { pointerId: 1 }); } await pag.waitForTimeout(40); }
  const cartel = () => pag.evaluate(() => /Sin un solo error/.test(document.body.innerText));
  ok(await cartel(), "al terminar sale el cartel del resultado");
  await pag.click('button:has-text("☰ Escalas mayores")'); await pag.waitForSelector('[aria-label="Elegir una serie de ejercicios"]');
  ok(!(await cartel()), "con la lista de ejercicios abierta, el cartel no la tapa");
  await pag.click('[aria-label="Elegir una serie de ejercicios"] button[aria-label="Cerrar"]'); ok(await cartel(), "al cerrar la lista, el cartel vuelve");
  await ctx.close();
}
// Pantalla limpia de la Práctica guiada (7-dic, Mauro): con ⛶ el teclado ocupa toda la pantalla, las barras se esconden mientras se toca y
// asoman al tocar una esquina libre; tocar el teclado las vuelve a esconder
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  await pestana(pag, "Práctica guiada"); await pag.waitForSelector("[data-guiada]");
  const ancho = () => pag.evaluate(() => document.querySelector("[data-btn]").getBoundingClientRect().width);
  const oculta = (d) => pag.evaluate((d) => document.querySelector(`[data-mandos="${d}"]`).getAttribute("aria-hidden"), d);
  if (await pag.$('button:has-text("◫ Las dos")')) await pag.click('button:has-text("◫ Las dos")');   // una mano, como en la foto de Mauro
  await pag.waitForSelector('button:has-text("◧ Una mano")'); await pag.waitForTimeout(200);
  const antes = await ancho();
  await pag.click('[aria-label^="Pantalla limpia"]'); await pag.click('button:has-text("Empezar")'); await pag.waitForSelector('[data-btn][data-estado="pide"]'); await pag.waitForTimeout(300);
  const despues = await ancho();
  ok(despues > antes * 1.1, `con la pantalla limpia los botones crecen (${antes.toFixed(1)} → ${despues.toFixed(1)} px)`);
  ok(await oculta("arriba") === "true" && await oculta("abajo") === "true", "mientras se toca, las barras de arriba y de abajo se esconden");
  const libre = await pag.evaluate(() => { const W = innerWidth, H = innerHeight; for (const [x, y] of [[3, 3], [W - 3, 3], [3, H - 3], [W - 3, H - 3]]) { const el = document.elementFromPoint(x, y); if (el && !el.closest("[data-btn]")) return [x, y]; } return null; });
  ok(!!libre, "hay una esquina libre de botones");
  if (libre) { await pag.mouse.click(libre[0], libre[1]); await pag.waitForTimeout(250); }
  ok(await oculta("abajo") === "false", "un toque en una esquina asoma los mandos");
  await pag.dispatchEvent('[data-btn][data-estado="pide"]', "pointerdown"); await pag.waitForTimeout(250);
  ok(await oculta("abajo") === "true", "tocar el teclado los vuelve a esconder");
  if (libre) { await pag.mouse.click(libre[0], libre[1]); await pag.waitForTimeout(250); }
  await pag.click('[data-mandos="abajo"] button:has-text("Pausa")'); await pag.waitForTimeout(250);
  ok(await oculta("abajo") === "false" && await oculta("arriba") === "false", "en pausa los mandos quedan a la vista");
  await pag.click('[aria-label="Salir de la pantalla limpia"]'); await pag.waitForTimeout(250);
  ok(Math.abs(await ancho() - antes) < 1, "⤢ vuelve al teclado de siempre");
  ok(errores.length === 0, "sin errores en la consola (pantalla limpia): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// ── Etapa 6: «Mis tareas» abre justo ese ejercicio ──
{
  const { ctx, pag, errores } = await entrar("alumno", { ...SEM_CONT,
    "clases/c9": { docente: "p1", nombre: "De otra persona", alumnos: ["a1"], ejercicios: [], creada: 2 },
    "clases/c1": { docente: "p1", nombre: "Escalas y una canción", alumnos: ["prueba"], creada: 1, ejercicios: [
      { id: "t0", tipo: "texto", texto: "Con metrónomo" },
      { id: "t1", tipo: "escala", root: "C", escala: "mayor", mano: "der", dir: "sube", fuelle: "abre" },
      { id: "t2", tipo: "escala", root: "G", escala: "mayor", mano: "der", dir: "sube", fuelle: "abre" },
      { id: "t3", tipo: "cancion", cancion: "cumparsita-a", cancionTitulo: "La Cumparsita", modo: "ritmo" },
    ] } });
  await pag.waitForSelector(".inicio-tarjeta", { timeout: 15000 });
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const entendido = await pag.$('[role="dialog"] button:has-text("Entendido")'); if (entendido) await entendido.click();
  await pag.click('button:has-text("Mis tareas")'); await pag.waitForSelector("text=Escalas y una canción", { timeout: 8000 });
  ok((await pag.$$('button:has-text("▶ Practicar")')).length === 3, "Mis tareas ofrece «Practicar» en las dos escalas y en la canción (no en el texto)");
  ok(!(await pag.$('button:has-text("En el Entrenador")')), "sin el Entrenador habilitado hay un solo botón para practicar");
  ok(!/De otra persona|Hz|dispositivo|Entraste como/.test(await txt()), "no se ven las clases de otros ni los avisos de la versión vieja");
  // la segunda escala (Sol) abre ESE ejercicio en la Práctica guiada, no el primero de la serie
  await pag.click('[data-tarea="t2"] >> button:has-text("▶ Practicar")'); await pag.waitForSelector("[data-guiada]");
  await pag.waitForFunction(() => /Escala mayor de Sol/.test(document.body.innerText), null, { timeout: 5000 });
  ok(/ejercicio 2 de 2/.test(await txt()), "abre la Práctica guiada en el ejercicio exacto de la tarea (el 2 de 2): " + (await txt()).slice(0, 220));
  // se toca hasta el final: la tarea queda marcada y se ofrece volver
  await pag.click('button:has-text("Empezar")');
  for (let i = 0; i < 12 && !(await pag.$('[role="status"]:has-text("Terminaste"), [role="status"]:has-text("Sin un solo error")')); i++) {
    const b = await pag.$('[data-btn][data-estado="pide"]'); if (b) await b.click({ force: true }); await pag.waitForTimeout(120);
  }
  await pag.waitForSelector('button:has-text("Volver a mis tareas")', { timeout: 5000 });
  ok(true, "al terminar la escala se ofrece «Volver a mis tareas»");
  const hechas = JSON.stringify(await pag.evaluate(() => (window.__BD["progreso/prueba"] || {}).hechas));
  ok(hechas === '{"t2":true}', "y sólo ESA tarea queda marcada como hecha, en su cuenta: " + hechas);
  await pag.click('button:has-text("Volver a mis tareas")'); await pag.waitForSelector("text=Escalas y una canción");
  ok(/✓ Hecha/.test(await txt()), "de vuelta en Mis tareas se ve «✓ Hecha»");
  // la canción de la tarea
  await pag.click('[data-tarea="t3"] >> button:has-text("▶ Practicar")'); await pag.waitForSelector("[data-cancion]");
  ok(/La Cumparsita/.test(await pag.innerText('[data-cuenta-notas]')) && (await pag.getAttribute("[data-cancion]", "data-modo")) === "ritmo", "la tarea de canción abre esa canción en el modo pedido (Ritmo)");
  await pag.click('[aria-label="Salir de las canciones"]'); await pag.waitForSelector("text=Escalas y una canción");
  ok(true, "«✕ Salir» de una canción abierta desde una tarea vuelve a Mis tareas");
  // la Práctica guiada abierta desde el inicio sigue siendo la de siempre
  await pag.click('[aria-label="Volver al inicio"]').catch(() => {});
  ok(errores.length === 0, "sin errores en la consola (tareas): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// Etapa 7: un alumno con sólo dos modos del Entrenador habilitados ve el Entrenador con esos dos modos
{
  const { ctx, pag, errores } = await entrar("alumno", { "habilitaciones/prueba": { perfil: "personalizado", extras: ["entrenador:forma", "entrenador:escalas"], aprobadoPor: "x", aprobadoEn: 1 } });
  await pag.waitForSelector("[data-practicar]", { timeout: 15000 }).catch(() => {});
  const entendido = await pag.$('[role="dialog"] button:has-text("Entendido")'); if (entendido) { await entendido.click(); await pag.waitForTimeout(300); }
  await pag.click('[data-ir="explorar"]'); await pag.waitForSelector("[data-explorar]");
  const t = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  ok(/Para practicar: Armar el teclado, Escalas/.test(t), "Explorar ofrece el Entrenador y dice cuáles modos tiene: " + t.slice(0, 240));
  await pag.click('.inicio-extra:has-text("Entrenador")'); await pag.waitForSelector('button:has-text("Escalas")', { timeout: 8000 });
  const modos = await pag.$$eval("button", (bs) => bs.map((b) => b.innerText.trim()).filter((x) => /^(◯|📐|♪|🎨|🎶|🎼) /.test(x)));
  ok(modos.length === 2 && /Armar el teclado/.test(modos[0]) && /Escalas/.test(modos[1]), "el menú de modos tiene sólo los dos habilitados: " + modos.join(" | "));
  ok(/Armá el teclado/.test(await pag.evaluate(() => document.body.innerText)), "y abre en el primero que tiene");
  await pag.click('button:has-text("🎶 Escalas")'); await pag.waitForTimeout(300);
  ok(/Escalas/.test(await pag.evaluate(() => document.body.innerText)), "cambia al otro modo habilitado");
  ok(errores.length === 0, "sin errores en la consola (Entrenador por modos): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// Los botones grandes del administrador: ver el sitio como alumno y como profesor (vista previa)
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  const BD = () => pag.evaluate(() => JSON.stringify(window.__BD));
  await sala(pag, "admin"); await pag.waitForSelector(".puerta-admin");
  ok((await pag.$$(".ver-como-rol-alumno")).length === 1 && /Ver el sitio como alumno/.test(await txt()) && /Ver el sitio como profesor/.test(await txt()), "«Ver el sitio como…» está en Administración, una sola vez");
  // como alumno
  await pag.click(".ver-como-rol-alumno"); await pag.waitForSelector(".inicio-tarjeta");
  let t = await txt();
  ok(!!(await pag.$(".banner-ver-como")) && /un alumno \(Principiante\)/.test(t) && (await pag.$$(".inicio-tarjeta")).length === 2, "como alumno: franja de aviso y el inicio del alumno (nivel Principiante)");
  ok(!(await pag.$(".franja-rol")) && (await pag.$$(".nav-item")).length === 0, "sin franja de rol ni menú: es la pantalla del alumno");
  await pag.click('[data-ir="explorar"]'); await pag.waitForSelector("[data-explorar]");
  const hay = () => pag.$$eval(".inicio-extra", (l) => l.map((e) => e.innerText).join("|").replace(/\s+/g, " "));
  await pag.click('[data-nivel-previa="avanzado"]'); await pag.waitForTimeout(300);
  ok(!/Teoría|Entrenador|Modos/.test(await hay()) && /un alumno \(Avanzado\)/.test(await txt()), "niveles-2: «Avanzado» de base tampoco trae herramientas en desarrollo (cambian los ejercicios)");
  await pag.click('[data-nivel-previa="intermedio"]'); await pag.waitForTimeout(300);
  { const ex = await hay();
    ok(!/Teoría|Entrenador|Modos/.test(ex) && /un alumno \(Intermedio\)/.test(await txt()), "«Intermedio» de base: lo básico, sin herramientas en desarrollo: " + ex.replace(/\s+/g, " ")); }
  await pag.click('button:has-text("Salir de esta vista")'); await pag.waitForSelector(".puerta-admin");
  ok(!(await pag.$(".banner-ver-como")), "«Salir de esta vista» vuelve a la Administración");
  // como profesor
  await pag.click(".ver-como-rol-profesor"); await pag.waitForSelector(".franja-rol[data-rol=profesor]");
  const fr = (await (await pag.$(".franja-rol")).innerText()).replace(/\s+/g, " ");
  ok(/Practicar/.test(fr) && /Mis alumnos/.test(fr) && !/Administración/.test(fr), "como profesor: Mis alumnos, Mensajes y Practicar, sin Administración: " + fr);
  ok(/un profesor/.test(await txt()) && /nada se guarda/.test(await txt()), "el aviso dice que es una vista previa");
  const antes = await BD();
  await persona(pag, "a1");
  await pag.click('[data-tilde="modos"]');
  ok(/Proponer al administrador/.test(await (await pag.$(".guardar-habilitacion")).innerText()), "la ficha se ve como la ve un profesor («Proponer al administrador»)");
  await pag.click(".guardar-habilitacion"); await pag.waitForTimeout(400);
  ok(/vista previa/i.test(await txt()) && (await BD()) === antes, "pero en la vista previa NO se guarda nada en la base");
  await pag.click('button:has-text("Salir de esta vista")'); await pag.waitForSelector(".puerta-admin");
  ok(!!(await pag.$('[data-sala-nav="admin"]')), "al salir vuelve la franja del administrador");
  ok(errores.length === 0, "sin errores en la consola (ver como): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// Un alumno con herramientas habilitadas: las ve, y no ve las demás
{
  const { ctx, pag, errores } = await entrar("alumno", { "habilitaciones/prueba": { perfil: "personalizado", extras: ["teoria", "modos"], aprobadoPor: "x", aprobadoEn: 1, pedido: { perfil: "completo", extras: ["teoria", "modos", "codigo", "entrenador"], por: "p1", en: 2, estado: "pendiente" } } });
  await pag.waitForSelector("[data-practicar]", { timeout: 15000 }).catch(() => {});
  const entendido = await pag.$('[role="dialog"] button:has-text("Entendido")'); if (entendido) { await entendido.click(); await pag.waitForTimeout(300); }
  await pag.click('[data-ir="explorar"]'); await pag.waitForSelector("[data-explorar]");
  const t = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  ok((await pag.$$(".inicio-extra")).length >= 4 && /Entender la música/i.test(t) && /Teoría/.test(t) && /Modos/.test(t), "el alumno ve en Explorar sus dos herramientas habilitadas, con Colores y Quintas: " + (await pag.$$(".inicio-extra")).length + " · " + t.slice(0, 220));
  ok(!/Entrenador|El Código/.test((await pag.$$eval(".inicio-extra", (l) => l.map((e) => e.innerText).join("|")))), "y NO ve lo que su profesor pidió pero el administrador no aprobó todavía");
  ok((await pag.$$(".nav-item")).length === 0 && !(await pag.$(".franja-rol")), "sigue sin menú ni franja");
  await pag.click('.inicio-extra:has-text("Teoría")'); await pag.waitForTimeout(500);
  ok(!!(await pag.$('[aria-label="Volver a Explorar"]')) && (await pag.$$(".inicio-tarjeta")).length === 0, "abre la herramienta habilitada");
  ok(errores.length === 0, "sin errores en la consola del alumno con extras: " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// ── iconos-1 (26-dic-2026): los dos íconos del teléfono ──
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN, "/?entra=alumno");
  await pag.waitForSelector("[data-practicar]", { timeout: 15000 }).catch(() => {});
  const b = await pag.innerText(".banner-ver-como");
  ok(/Entraste como alumno/.test(b) && !/Salir de esta vista/.test(b) && !(await pag.$(".franja-rol")) && !(await pag.$(".nav-item")), "el ícono de alumno abre directo como alumno, aunque la cuenta sea de administrador: " + b);
  await pag.click('[data-nivel-previa="avanzado"]'); await pag.goto(origen + "/?entra=alumno"); await pag.waitForSelector("[data-practicar]");
  ok(await pag.$eval('[data-nivel-previa="avanzado"]', (x) => x.getAttribute("aria-pressed") === "true"), "y recuerda el nivel elegido");
  await pag.goto(origen + "/"); await pag.waitForSelector("[data-practicar]"); ok(!!(await pag.$(".banner-ver-como")), "pasar por otra página y volver no cambia de vista");
  await pag.click("[data-practicar]"); await pag.waitForTimeout(700); await pag.screenshot({ path: path.join(os.tmpdir(), "icono-practica.png") });
  const otra = await ctx.newPage(); await otra.goto(origen + "/?entra=administrador"); await otra.waitForSelector(".franja-rol", { timeout: 15000 });
  ok(!(await otra.$(".banner-ver-como")) && /Administración/.test(await otra.innerText(".franja-rol")), "el ícono de administrador abre la administración, con el otro abierto al lado");
  ok(errores.length === 0, "sin errores en la consola (íconos): " + errores.join(" | ").slice(0, 200));
  for (const q of ["alumno", "administrador"]) { const p = await ctx.newPage(); await p.goto(`${origen}/${q}.html`); ok(/Agregar a inicio/.test(await p.innerText("main")) && p.url().endsWith(q + ".html") && await p.$eval("main img", (i) => i.complete && i.naturalWidth === 180), `la página del ícono de ${q} dice cómo agregarlo`); await p.screenshot({ path: path.join(os.tmpdir(), `icono-${q}.png`) }); }
  await ctx.close();
  const al = await entrar("alumno", {}, "/?entra=administrador"); await al.pag.waitForSelector("[data-practicar]", { timeout: 15000 });
  ok(!(await al.pag.$(".franja-rol")), "un alumno con el ícono de administrador sigue viendo sólo lo suyo"); await al.ctx.close();
}
// ── niveles-1 (10-dic-2026, v17): Administración → Niveles, el límite del profesor y el profesor que habilita directo ──
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  const txt = async () => (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  await sala(pag, "admin"); await pag.waitForSelector(".puerta-admin");
  await pag.click('button.puerta-admin:has(span:text-is("Niveles"))'); await pag.waitForSelector("[data-nivel-edita]");
  let t = await txt();
  const T = (id) => pag.getAttribute(`[data-tilde="${id}"]`, "aria-checked");
  ok((await pag.$$("[data-nivel-edita]")).length === 4 && /Todos los alumnos/.test(t) && /Principiante/.test(t) && /Intermedio/.test(t) && /Avanzado/.test(t), "se arma para todos los alumnos o para un nivel");
  ok((await pag.$$("[data-seccion]")).length === 4 && /Práctica guiada/.test(t) && /Entender la música/.test(t) && /Acordes y armonía/.test(t), "la lista va por secciones de la app");
  ok(await T("g:penta") === "mixed" && await T("teoria") === "false" && await T("cancion") === "true" && await T("g:melodias") === "false", "«Todos» dice qué tienen los tres, qué sólo algunos y qué ninguno");
  await pag.click('[data-abrir="g:penta"]'); ok(/Sólo Intermedio y Avanzado/.test(await txt()), "y quiénes lo tienen");
  await pag.click('[data-tilde="g:penta"]'); await pag.click('[data-tilde="circle"]');   // las pentatónicas para todos; Quintas, para nadie
  await pag.click('[data-nivel-edita="inicial"]'); ok(await T("g:penta") === "true" && await T("circle") === "false" && !/Sólo/.test(await pag.innerText("[data-lista-accesos]")), "lo tildado en «Todos» queda en cada nivel");
  await pag.click('[data-tilde="seccion:guiada"]'); await pag.click('[data-tilde="seccion:guiada"]');
  ok(await pag.isDisabled(".guardar-niveles") && /al menos un ejercicio/.test(await txt()), "un nivel sin un solo ejercicio no se guarda, y lo dice");
  await pag.click('button:has-text("Descartar")'); ok(await T("circle") === "true", "«Descartar» vuelve a lo guardado");
  await pag.click('[data-nivel-edita="todos"]'); await pag.click('[data-tilde="circle"]');
  await pag.click('[data-nivel-edita="intermedio"]'); await pag.click('[data-tilde="modos"]'); await pag.click('[data-abrir="g:melodias"]'); await pag.click('[data-tilde="mel-mayor"]');
  ok(await pag.isDisabled(".ver-como-nivel") && /Guardá los cambios/.test(await txt()), "con cambios sin guardar, primero se guarda y después se mira");
  await pag.click(".guardar-niveles"); await pag.waitForTimeout(500);
  const cfg = await pag.evaluate(() => window.__BD["config/niveles"]);
  ok(!!cfg && cfg.intermedio.extras.join() === "modos" && cfg.intermedio.series.includes("mel-mayor") && cfg.inicial.extras.length === 0 && ["inicial", "intermedio", "avanzado"].every((n) => cfg[n].sacar.join() === "circle") && cfg.avanzado.series.length === 0 && !!cfg.por, "«Guardar los niveles» deja los tres paquetes: " + JSON.stringify(cfg));
  await pag.click(".ver-como-nivel"); await pag.waitForSelector(".banner-ver-como");
  await pag.click('[data-ir="explorar"]'); await pag.waitForSelector("[data-explorar]");
  { const ex = await pag.$$eval(".inicio-extra", (l) => l.map((e) => e.innerText).join("|"));
    ok(/un alumno \(Intermedio\)/.test(await txt()) && /Modos/.test(ex) && /Colores/.test(ex) && !/Quintas/.test(ex), "«👁 Ver el sitio como un alumno Intermedio» muestra el paquete recién guardado: " + ex.replace(/\s+/g, " ")); }
  await pag.click('button:has-text("Salir de esta vista")'); await pag.waitForSelector("[data-nivel-edita]", { timeout: 5000 }).catch(() => {});
  ok(!!(await pag.$("[data-nivel-edita]")), "al salir vuelve a Niveles");
  // Profesores: el límite
  await sala(pag, "alumnos"); await pag.click('[data-solapa="profesores"]'); await pag.waitForSelector(".ficha-profesor");
  ok(await pag.getAttribute('.ficha-profesor[data-profesor="p1"] [data-limite]', "data-limite") === "sin" && /Sin límite: puede todo/.test(await txt()), "un profesor sin documento no tiene límite");
  await pag.click('.ficha-profesor[data-profesor="p1"] .editar-limite');
  await pag.click('.ficha-profesor[data-profesor="p1"] .interruptor[aria-label="Acordeón"]');
  await pag.click('.ficha-profesor[data-profesor="p1"] .guardar-limite'); await pag.waitForTimeout(500);
  const lim = await pag.evaluate(() => window.__BD["habilitaciones/p1"]);
  ok(!!lim && lim.extras.includes("teoria") && !lim.extras.includes("acordeon") && !!lim.aprobadoPor, "el administrador le pone un límite (todo menos el Acordeón)");
  ok(Object.keys(await pag.evaluate(() => window.__BD)).some((k) => k.startsWith("habilitaciones/p1/registro/")), "y queda en el registro");
  await pag.click('.ficha-profesor[data-profesor="p1"] .ver-como-profesor'); await pag.waitForSelector(".franja-rol[data-rol=profesor]"); const conSu = /Mariano/.test(await txt()); await sala(pag, "practicar"); await pag.waitForSelector(".nav-item", { state: "attached" });
  ok(!(await pag.$('.nav-item:has-text("Acordeón")')) && conSu, "«Ver como este profesor» muestra su app sin lo que no puede dar");
  await pag.click('button:has-text("Salir de esta vista")'); await pag.waitForTimeout(400);
  ok(errores.length === 0, "sin errores en la consola (niveles del administrador): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
{
  // el profesor SIN límite habilita directo y elige el nivel de su alumno
  const SEM = Object.fromEntries(Object.entries(SEM_PROF).filter(([k]) => k !== "habilitaciones/prueba"));
  const { ctx, pag, errores } = await entrar("docente", SEM);
  await pag.waitForSelector(".franja-rol", { timeout: 15000 });
  await pag.waitForSelector("[data-ver-niveles]", { timeout: 5000 }).catch(() => {});
  ok((await pag.$$("[data-ver-niveles] .ver-como-nivel")).length === 3, "«Mis alumnos» ofrece ver el sitio como un alumno de cada nivel");
  await persona(pag, "a1");
  await pag.click('[data-tilde="entrenador"]'); await pag.waitForTimeout(300);
  ok(/^Guardar$/.test((await (await pag.$(".guardar-habilitacion")).innerText()).trim()), "sin límite, el profesor no propone: guarda");
  await pag.click(".guardar-habilitacion"); await pag.waitForTimeout(500);
  const d = await pag.evaluate(() => window.__BD["habilitaciones/a1"]);
  ok(d.extras.includes("entrenador") && d.aprobadoPor === "prueba" && !(d.pedido && d.pedido.estado === "pendiente"), "y vale al instante, a su nombre");
  await pag.click('[data-elige-nivel="avanzado"]'); await pag.click(".guardar-nivel"); await pag.waitForTimeout(500);
  ok((await pag.evaluate(() => window.__BD["usuarios/a1"])).nivel === "avanzado", "el profesor cambia el nivel de su alumno");
  // simple-1: el profesor le quita al alumno un grupo de ejercicios y le agrega uno que su nivel no trae
  await pag.click('[data-tilde="g:escalas"]'); await pag.click('[data-tilde="g:melodias"]'); await pag.click('[data-tilde="cancion"]'); await pag.click('[data-abrir="g:arpegios"]'); await pag.click('[data-tilde="arp-m-none"]');
  ok(await pag.evaluate(() => { const b = document.querySelector(".guardar-habilitacion"), r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b; }), "«Guardar» queda siempre a la vista, sin que lo tape el menú de abajo");
  ok(/Quitado a este alumno/.test(await pag.evaluate(() => document.body.innerText)), "cada línea dice en qué se aparta de su nivel");
  await pag.click(".guardar-habilitacion"); await pag.waitForTimeout(500);
  const aj = await pag.evaluate(() => window.__BD["habilitaciones/a1"]);
  ok(aj.sacar.join() === "cancion,g:escalas,arp-m-none" && aj.series.join() === "g:melodias" && aj.extras.includes("entrenador"), "se guarda sólo lo que se aparta de su nivel (y no toca sus herramientas): " + JSON.stringify([aj.series, aj.sacar]));
  ok((await pag.evaluate(() => document.body.innerText)).includes("Listo: el alumno ya ve lo nuevo"), "y lo dice");
  await pag.click(".ver-como"); await pag.waitForSelector("[data-inicio]");
  ok(!(await pag.$('[data-ir="cancion"]')) && !!(await pag.$('[data-ir="explorar"]')) && !!(await pag.$("[data-practicar]")), "ese alumno ya no ve Canciones en su inicio");
  ok(errores.length === 0, "sin errores en la consola (profesor sin límite): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// ── idioma-1 (22-dic-2026): el mismo sitio en inglés, con las tres vistas; los nombres de las personas no se traducen ──
{
  const { ctx, pag, errores } = await entrar("alumno", {});
  await pag.waitForSelector("[data-practicar]", { timeout: 15000 });
  await pag.goto(new URL("/?lang=en", pag.url()).href); await pag.waitForSelector("[data-practicar]", { timeout: 15000 });
  await pag.waitForFunction(() => /Practice/.test(document.body.innerText), null, { timeout: 5000 }).catch(() => {});
  const t = (await pag.innerText("[data-inicio]")).replace(/\s+/g, " ");
  ok(/Practice/.test(t) && /Songs/.test(t) && /Explore/.test(t) && !/Practicar|Canciones|Explorar/.test(t), "?lang=en pone el inicio del alumno en inglés: " + t);
  await pag.goto(new URL("/", pag.url()).href); await pag.waitForSelector("[data-practicar]"); await pag.waitForTimeout(400);
  ok(/Practice/.test(await pag.innerText("[data-inicio]")), "y queda elegido para la próxima vez");
  ok(await pag.evaluate(() => document.documentElement.lang) === "en", "la página se declara en inglés");
  ok(errores.length === 0, "sin errores en la consola (inglés, alumno): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
{
  const { ctx, pag, errores } = await entrar("admin", SEM_ADMIN);
  await pag.waitForSelector("[data-sala-nav]", { timeout: 15000 });
  await pag.goto(new URL("/?lang=en", pag.url()).href); await pag.waitForSelector("[data-sala-nav]", { timeout: 15000 }); await sala(pag, "alumnos"); await pag.waitForSelector("[data-alumno]"); await pag.waitForTimeout(700);
  const t = (await pag.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
  ok(/People/.test(t) && /Messages/.test(t) && /Students/.test(t) && /Teachers/.test(t) && !/Mensajes|Alumnos|Administración/.test(t) && /Ana/.test(t) && /Mariano/.test(t), "la sala del administrador en inglés, con los nombres intactos: " + t.slice(0, 260));
  ok(errores.length === 0, "sin errores en la consola (inglés, administrador): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
// ── integrantes-1 (28-dic-2026): hasta cinco personas en una cuenta; cada integrante es un alumno completo (public/cuenta/integrantes.js) ──
const BETO = { nombre: "Beto", rol: "alumno", activo: true, cuenta: "prueba", nivel: "avanzado", docente: "p2", creado: 1 };
const cap = async (pag, n) => { if (process.env.CAPTURA2) await pag.screenshot({ path: process.env.CAPTURA2 + "-" + n + ".png" }); };
{
  const { ctx, pag, errores } = await entrar("alumno", { "habilitaciones/prueba": { extras: ["acordeon"] }, "progreso/prueba": { acordeon: { meta: 15, hechos: {} } } });
  await pag.waitForSelector("[data-practicar]", { timeout: 15000 });
  const e = await pag.$('[role="dialog"] button:has-text("Entendido")'); if (e) await e.click();
  ok(!(await pag.$("[data-quien-toca]")) && !(await pag.$("[data-que-instrumento]")) && !(await pag.$("[data-otra-persona]")), "una cuenta de una sola persona no pregunta nada");
  await pag.click('[aria-label^="Tu cuenta"]'); await pag.click("[data-abre-integrantes]"); await pag.waitForSelector("[data-integrantes]");
  await pag.click('[data-integrante="prueba"] [data-nivel-elegido="intermedio"]'); await pag.waitForTimeout(100);
  ok((await pag.evaluate(() => window.__BD["usuarios/prueba"].nivel)) === "intermedio", "sin profesor, elige su nivel");
  await pag.fill("[data-nuevo-integrante]", "Beto"); await pag.click('form [data-nivel-elegido="avanzado"]'); await cap(pag, 1); await pag.click("[data-sumar]");
  await pag.waitForSelector('[data-integrante="prueba~2"]');
  const f = await pag.evaluate(() => window.__BD["usuarios/prueba~2"]);
  ok(f.nombre === "Beto" && f.nivel === "avanzado" && f.cuenta === "prueba" && f.rol === "alumno" && !f.docente, "suma a otra persona con su nivel: " + JSON.stringify(f));
  await pag.click("[data-cerrar-integrantes]"); await pag.waitForSelector("[data-quien-toca]"); await cap(pag, 2);
  ok((await pag.$$("[data-quien-toca] [data-persona]")).length === 2 && !(await pag.$("[data-practicar]")), "y desde ahí pregunta quién toca");
  await pag.click('[data-persona="prueba~2"]'); await pag.waitForSelector("[data-practicar]");
  ok(/Hola, Beto/.test(await pag.innerText("[data-inicio]")) && (await pag.evaluate(() => window.__NIVEL.id)) === "avanzado" && !(await pag.$("[data-que-instrumento]")), "la app se abre para esa persona, con su nivel y sin las herramientas de la otra");
  await cap(pag, 3);
  await pag.evaluate(async () => { window.__medir("guiada-prueba", true); await window.__PROG.guardar({ acordeon: { meta: 30 } }); await window.__PROG.dias("2000-01-01"); });
  const p = await pag.evaluate(() => ({ uno: window.__BD["progreso/prueba"], dos: window.__BD["progreso/prueba~2"], dias: Object.entries(window.__BD).filter(([k]) => /^progreso\/.*\/dias\//.test(k)) }));
  ok(p.uno.acordeon.meta === 15 && p.dos.acordeon.meta === 30, "lo de uno no pisa lo del otro");
  ok(p.dias.some(([k, v]) => k.startsWith("progreso/prueba~2/") && v.ej && v.ej["guiada-prueba"].a === 1) && !p.dias.some(([k, v]) => k.startsWith("progreso/prueba/") && v.ej && v.ej["guiada-prueba"]), "lo que practica queda sólo a su nombre");
  await pag.click("[data-otra-persona]"); await pag.click('[data-persona="prueba"]'); await pag.waitForSelector("[data-que-instrumento]");
  ok((await pag.$$("[data-instrumento]")).length === 2, "a quien tiene el acordeón le pregunta con qué instrumento");
  await pag.click('[data-instrumento="bandoneon"]'); await pag.waitForSelector("[data-practicar]");
  ok(/Hola, Prueba/.test(await pag.innerText("[data-inicio]")) && !!(await pag.$("[data-cambiar-instrumento]")), "y sigue en su inicio, con cómo cambiar");
  await pag.click('[aria-label^="Tu cuenta"]'); await pag.click("[data-abre-integrantes]"); await pag.click('[data-sacar="prueba~2"]'); await pag.click('[data-sacar="prueba~2"]'); await pag.waitForSelector('[data-integrante="prueba~2"]', { state: "detached" });
  ok(await pag.evaluate(() => window.__BD["usuarios/prueba~2"].fuera === true && !!window.__BD["progreso/prueba~2"]), "sacar a alguien no borra su avance");
  ok(errores.length === 0, "sin errores en la consola (integrantes): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
{ // cada uno con su profesor y su clase
  const { ctx, pag, errores } = await entrar("alumno", { "usuarios/prueba~2": BETO, "clases/k": { docente: "p2", nombre: "Los jueves", alumnos: ["prueba~2"], ejercicios: [{ id: "e1", tipo: "texto", texto: "Con metrónomo" }], creada: 1 } });
  await pag.waitForSelector("[data-quien-toca]", { timeout: 15000 }); await pag.click('[data-persona="prueba~2"]'); await pag.waitForSelector("[data-inicio]"); await pag.waitForTimeout(400);
  const e = await pag.$('[role="dialog"] button:has-text("Entendido")'); if (e) await e.click();
  ok((await pag.evaluate(async () => (await window.__CLA.api.deAlumno(window.__CLA.api.yo.id)).length)) === 1 && (await pag.evaluate(() => window.__MSG.alumno.docente)) === "p2", "quien tiene profesor ve su clase y le escribe a él");
  await pag.click('[aria-label^="Tu cuenta"]'); await pag.click("[data-abre-integrantes]");
  ok(!!(await pag.waitForSelector('[data-integrante="prueba~2"] [data-con-profesor]')) && !(await pag.$('[data-integrante="prueba~2"] [data-nivel-elegido]')), "con profesor, el nivel no se elige");
  await pag.click("[data-cerrar-integrantes]"); await pag.click("[data-otra-persona]"); await pag.click('[data-persona="prueba"]'); await pag.waitForSelector("[data-inicio]"); await pag.waitForTimeout(300);
  ok((await pag.evaluate(async () => (await window.__CLA.api.deAlumno(window.__CLA.api.yo.id)).length)) === 0 && !(await pag.evaluate(() => window.__MSG.alumno.docente)), "y el otro, sin profesor, no tiene esa clase");
  ok(errores.length === 0, "sin errores en la consola (integrantes con profesor): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
{ // el equipo los ve por separado
  const hoy = EST.hoyLocal();
  const { ctx, pag, errores } = await entrar("admin", { "usuarios/c1": { activo: true, rol: "alumno", nombre: "Ana", mail: "c@ejemplo.invalid" }, "usuarios/p2": { activo: true, rol: "docente", nombre: "Dora", mail: "d@ejemplo.invalid" },
    "usuarios/c1~2": { ...BETO, cuenta: "c1" }, "usuarios/c1~3": { ...BETO, nombre: "Caro", cuenta: "c1", fuera: true },
    "progreso/c1": { cuestan: { x: { titulo: "Canciones de prueba", tramos: [{ desde: 4, hasta: 6 }], pasaje: { de: "Mib4", a: "Re4" }, vel: 0.8, pct: 0.7, en: Date.now() } } }, "progreso/c1~2": { acordeon: { meta: 20 } }, ["progreso/c1~2/dias/" + hoy]: { min: { acordeon: 7 }, en: 1 } });
  await pag.waitForSelector("[data-sala-nav]", { timeout: 15000 }); await sala(pag, "alumnos"); await pag.waitForSelector('[data-alumno="c1~2"]', { timeout: 15000 });
  ok(!!(await pag.$('[data-alumno="c1"]')) && !(await pag.$('[data-alumno="c1~3"]')) && /Ana/.test(await pag.innerText('[data-alumno="c1~2"] [data-con]')), "cada integrante es un alumno más, y dice con quién comparte la cuenta");
  await cap(pag, 4);
  await persona(pag, "c1", "resumen"); await pag.waitForSelector("[data-cuestan]", { timeout: 8000 });
  ok(/compases 4 a 6/.test(await pag.innerText(".avance-alumno")) && !/Acordeón/.test(await pag.innerText(".avance-alumno")), "el avance de uno no trae el del otro");
  await persona(pag, "c1~2", "resumen"); await pag.waitForTimeout(500);
  ok(/Acordeón/.test(await pag.innerText(".avance-alumno")) && !(await pag.$("[data-cuestan]")), "ni al revés");
  ok(errores.length === 0, "sin errores en la consola (integrantes, administrador): " + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
await nav.close(); server.close();
console.log(`${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
