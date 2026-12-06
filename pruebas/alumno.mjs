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
import { vistaDe, puedeVerTab, tabSegura, salaDe, SALAS_DE, TAB_DE_SALA, FRANJA, SOLO_ADMIN, INICIO_ALUMNO, CONSULTA_ALUMNO, VISTAS } from "../src/shared/roles.js";

let pasadas = 0, fallidas = 0;
const ok = (c, t) => { if (c) pasadas++; else { fallidas++; console.log("✖ " + t); } };

// ── Parte 1 ──
ok(vistaDe("admin") === "admin" && vistaDe("docente") === "profesor" && vistaDe("alumno") === "alumno", "vistaDe: un rol, una vista");
ok(vistaDe(undefined) === "alumno" && vistaDe("loquesea") === "alumno" && vistaDe("") === "alumno", "un rol raro o ausente es alumno (lo mínimo)");
ok(VISTAS.length === 3, "son tres vistas: alumno, profesor, admin");
ok(INICIO_ALUMNO.join() === "guiada,cancion", "el corazón del alumno son Práctica guiada y Canciones (C7)");
ok(CONSULTA_ALUMNO.join() === "tareas,colors,circle", "enlaces chicos: Mis tareas, Colores y Quintas (C11, C15)");
const TODAS = ["inicio", "codigo", "teoria", "bandoneon", "ejecucion", "guiada", "cancion", "entrenador", "tareas", "organizador", "chord", "prog", "biblioteca", "circle", "colors", "modos"];
const PRACT = TODAS.filter((t) => !SOLO_ADMIN.includes(t));
for (const v of ["profesor", "admin"]) ok(PRACT.every((t) => puedeVerTab(v, t)), `${v} abre todas las pestañas de práctica`);
ok(SOLO_ADMIN.join() === "admin,avanzado", "lo exclusivo del administrador es Administración y Avanzado");
for (const t of SOLO_ADMIN) ok(puedeVerTab("admin", t) && !puedeVerTab("profesor", t) && !puedeVerTab("alumno", t), `${t}: sólo el administrador`);
ok(tabSegura("profesor", "admin") === "inicio" && tabSegura("profesor", "avanzado") === "inicio", "un profesor que pide Administración cae en el inicio");
ok(SALAS_DE.alumno.length === 0 && SALAS_DE.profesor.join() === "practicar,alumnos" && SALAS_DE.admin.join() === "practicar,alumnos,admin", "salas: alumno ninguna, profesor 2, administrador 3");
ok(salaDe("organizador") === "alumnos" && salaDe("admin") === "admin" && salaDe("avanzado") === "admin" && salaDe("codigo") === "practicar" && salaDe("ejecucion") === "practicar", "salaDe ubica cada pestaña");
ok(Object.values(TAB_DE_SALA).every((t) => puedeVerTab("admin", t)) && !FRANJA.alumno && FRANJA.profesor && FRANJA.admin, "franja: profesor y administrador, el alumno no");
const verAl = TODAS.filter((t) => puedeVerTab("alumno", t));
ok(verAl.sort().join() === ["circle", "colors", "guiada", "cancion", "inicio", "tareas"].sort().join(), "el alumno abre sólo inicio, guiada, canciones, tareas, colores y quintas: " + verAl.join());
for (const t of ["codigo", "teoria", "bandoneon", "ejecucion", "organizador", "chord", "prog", "biblioteca", "modos"]) ok(!puedeVerTab("alumno", t), `el alumno NO abre ${t}`);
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
const firebaseFalso = (rol) => `
const usuario = { uid: "prueba", email: "prueba@ejemplo.invalid", emailVerified: true };
const ficha = { activo: true, rol: "${rol}", nombre: "Prueba", mail: "prueba@ejemplo.invalid" };
export const VERSION = "prueba"; export const firebaseConfig = {}; export const auth = {}; export const db = {};
export const A = { onAuthStateChanged: (_a, cb) => { setTimeout(() => cb(usuario), 0); return () => {}; }, signOut: async () => {} };
export const F = { doc: (...p) => ({ ruta: p.slice(1).join("/") }),
  onSnapshot: (ref, ok) => { setTimeout(() => ok({ exists: () => ref.ruta.startsWith("usuarios/"), data: () => ficha }), 0); return () => {}; },
  getDoc: async () => ({ exists: () => false, data: () => ({}) }), setDoc: async () => {}, increment: (n) => n, collection: () => ({}),
  getDocs: async () => ({ docs: [], forEach() {} }), query: () => ({}), where: () => ({}) };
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

async function entrar(rol) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 800 } });
  await ctx.route("**/*", (ruta) => {
    const u = new URL(ruta.request().url());
    if (u.origin !== origen) return ruta.abort();
    if (u.pathname === "/cuenta/firebase.js") return ruta.fulfill({ contentType: "text/javascript", body: firebaseFalso(rol) });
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
// Profesor y administrador: la app completa, más su franja
for (const rol of ["admin", "docente"]) {
  const { ctx, pag, errores } = await entrar(rol);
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
    ok((await pag.$$(".puerta-admin")).length === 3, "Administración tiene tres puertas (Cuentas, Alumnos y clases, Avanzado)");
    ok(/Cuentas/i.test(t) && /Avanzado/i.test(t) && /Próximamente/i.test(t) && /etapa 3/i.test(t), "Administración dice lo que todavía no está");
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
    await sala("Mis alumnos");
    ok((await pag.evaluate(() => document.body.innerText)).length > 50, "«Mis alumnos» abre el Organizador");
  }
  ok(errores.length === 0, `sin errores en la consola de ${rol}: ` + errores.join(" | ").slice(0, 200));
  await ctx.close();
}
await nav.close(); server.close();
console.log(`${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
