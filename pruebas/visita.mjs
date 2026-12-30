// pruebas/visita.mjs — quien llega sin ser alumno (26-dic-2026): la portada, probar sin cuenta, el pedido, la charla mientras espera y la aprobación con su profesor.
// Compila la app y abre un navegador, con la base de mentira. `node pruebas/visita.mjs [--fotos <carpeta>]`; `--portada` rehace la foto de la portada (public/entrada/practica.jpg).
import fs from "node:fs"; import http from "node:http"; import os from "node:os"; import path from "node:path";
import { execFileSync } from "node:child_process"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), fotos = process.argv.includes("--fotos") ? process.argv[process.argv.indexOf("--fotos") + 1] : "";
let bien = 0, mal = 0; const ok = (c, n) => { if (c) bien++; else { mal++; console.log("✖ " + n); } };

// `BD` es la base; `__USOS`, cada vez que la app la toca; `reglasViejas`: no deja la charla de quien espera ni los campos nuevos de la ficha.
const falso = ({ uid = "", bd = {}, reglasViejas = false }) => `
const BD = ${JSON.stringify(bd)}; let n = 0, cb0 = null; window.__BD = BD; window.__avisa = () => avisa(); window.__USOS = [];
let usuario = ${uid ? `{ uid: "${uid}", email: "${uid}@ejemplo.invalid", emailVerified: true, displayName: "Nueva", reload: async () => {}, getIdToken: async () => "" }` : "null"};
const no = () => Object.assign(new Error("no"), { code: "permission-denied" }), vieja = ${reglasViejas};
const usa = (q, r) => { window.__USOS.push(q + " " + (r.ruta || r.coleccion)); if (vieja && String(r.ruta || r.coleccion).startsWith("chats/")) throw no(); };
export const VERSION = "prueba", firebaseConfig = {}, auth = { get currentUser() { return usuario; } }, db = {};
export const A = { onAuthStateChanged: (_a, cb) => { cb0 = cb; setTimeout(() => cb(usuario), 0); return () => {}; }, signOut: async () => { usuario = null; cb0(null); },
  createUserWithEmailAndPassword: async (_a, mail) => { usuario = { uid: "nueva", email: mail, emailVerified: true, displayName: "", reload: async () => {}, getIdToken: async () => "" }; setTimeout(() => cb0(usuario), 0); return { user: usuario }; },
  updateProfile: async (u, d) => { u.displayName = d.displayName; }, sendEmailVerification: async () => {} };
const lee = (r) => ({ id: r.id, exists: () => r.ruta in BD, data: () => BD[r.ruta] }), escuchas = new Set(), avisa = () => escuchas.forEach((f) => f());
const hijos = (c) => { const pre = c.coleccion + "/"; return Object.keys(BD).filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes("/") && (!c.w || (c.w.op === "==" ? BD[k][c.w.c] === c.w.v : (BD[k][c.w.c] || []).includes ? (BD[k][c.w.c] || []).includes(c.w.v) : true))).map((k) => ({ id: k.slice(pre.length), data: () => BD[k] })); };
const pon = (r, v) => { if (vieja && r.ruta.startsWith("usuarios/") && ("acepto" in v || "docente" in v)) throw no(); BD[r.ruta] = v; };
export const F = {
  doc: (d, ...p) => (d && d.coleccion ? { ruta: d.coleccion + "/auto" + (++n), id: "auto" + n } : { ruta: p.join("/"), id: p[p.length - 1] }), collection: (_d, ...p) => ({ coleccion: p.join("/") }),
  onSnapshot: (r, si, noSale) => { const f = () => si(r.coleccion ? { docs: hijos(r) } : lee(r)); try { usa("escucha", r); } catch (e) { setTimeout(() => noSale && noSale(e), 0); return () => {}; } escuchas.add(f); setTimeout(f, 0); return () => escuchas.delete(f); },
  getDoc: async (r) => { usa("lee", r); return lee(r); }, getDocs: async (c) => { usa("lee", c); return { docs: hijos(c), forEach(f) { hijos(c).forEach(f); } }; },
  setDoc: async (r, v, o) => { usa("escribe", r); pon(r, o && o.merge ? { ...(BD[r.ruta] || {}), ...v } : v); avisa(); }, updateDoc: async (r, v) => { usa("escribe", r); BD[r.ruta] = { ...BD[r.ruta], ...v }; avisa(); }, addDoc: async (c, v) => { usa("escribe", c); BD[c.coleccion + "/auto" + (++n)] = v; }, deleteDoc: async (r) => { delete BD[r.ruta]; },
  deleteField: () => null, increment: (x) => x, documentId: () => "__id__", orderBy: () => null, limit: () => null, where: (c, op, v) => ({ c, op, v }), query: (c, ...w) => ({ ...c, w: w.find((x) => x && x.c !== "__id__") }),
  writeBatch: () => { const l = []; return { set: (r, v) => l.push([r, v]), update: (r, v) => l.push([r, { ...BD[r.ruta], ...v }]), delete: () => {}, commit: async () => { l.forEach(([r]) => usa("escribe", r)); l.forEach(([r, v]) => pon(r, v)); avisa(); } }; },
};
export async function cargarFirebase() { return true; }`;

const dist = fs.mkdtempSync(path.join(os.tmpdir(), "bandomaps-visita-"));
execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", dist, "--emptyOutDir", "--logLevel", "error"], { cwd: raiz, stdio: "inherit" });
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg" };
const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(dist, p);
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f)); });
await new Promise((x) => s.listen(0, "127.0.0.1", x)); const origen = "http://127.0.0.1:" + s.address().port;
const { chromium } = createRequire(import.meta.url)("playwright"), nav = await chromium.launch();
async function abrir(caso, { ruta = "/", antes = null, ancho = 390, alto = 800 } = {}) {
  const ctx = await nav.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: "block", deviceScaleFactor: fotos ? 2 : 1 }), errores = [];
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); return u.origin !== origen ? r.abort() : u.pathname === "/cuenta/firebase.js" ? r.fulfill({ contentType: "text/javascript", body: falso(caso) }) : r.continue(); });
  if (antes) await ctx.addInitScript(antes);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errores.push(e.message));
  await p.goto(origen + ruta, { waitUntil: "load" }); return { ctx, p, errores };
}
const hay = (p, sel) => p.locator(sel).count().then((c) => c > 0), foto = (p, n) => (fotos ? p.screenshot({ path: path.join(fotos, n + ".png") }) : null);
const sinVuelo = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const caso = async (nombre, f) => { try { await f(); } catch (e) { mal++; console.log("✖ " + nombre + ": " + String(e.message).split("\n")[0]); } };

if (process.argv.includes("--portada")) {
  const { p } = await abrir({}, { ancho: 1280, alto: 720 }); await p.click("[data-probar]"); await p.click('[data-visita-nivel="intermedio"]'); await p.click("[data-practicar]"); await p.waitForSelector("[data-btn]"); await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(raiz, "public/entrada/practica.jpg"), type: "jpeg", quality: 80 }); await nav.close(); s.close(); fs.rmSync(dist, { recursive: true, force: true }); process.exit(0);
}

const PIDE = { "usuarios/pide": { nombre: "Lucía", mail: "pide@ejemplo.invalid", rol: "alumno", activo: false, pidio: "alumno", nivel: "intermedio", creado: 5 } };
await Promise.all([
  caso("visitante", async () => {
    const { ctx, p, errores } = await abrir({});
    await p.waitForSelector("[data-presentacion]"); await foto(p, "1-portada");
    ok(!(await hay(p, "#pMail")) && (await sinVuelo(p)), "quien llega ve la portada, no el formulario de entrar");
    await p.click("[data-probar]"); await p.waitForSelector("[data-inicio]"); await foto(p, "2-inicio");
    ok((await p.locator("[data-pedir-alumno]").getAttribute("href")) === "/registro.html?rol=alumno", "el inicio ofrece pedir ser alumno");
    ok(!(await hay(p, '[data-accesos] [data-ir="mensajes"]')) && !(await hay(p, '[data-ir="tareas"]')) && (await hay(p, '[data-ir="calibrar"]')), "sin cuenta no se le ofrecen Mensajes ni Mis tareas");
    ok(await sinVuelo(p), "el inicio entra en el ancho del teléfono");
    await p.click('[data-visita-nivel="avanzado"]'); await p.waitForFunction(() => window.__NIVEL && window.__NIVEL.id === "avanzado");
    ok((await p.evaluate(() => window.__NIVEL.series.join())) === "*", "puede mirar los ejercicios de otro nivel");
    await p.click('[data-ir="explorar"]'); await p.waitForSelector("[data-explorar]");
    ok((await hay(p, '[data-faltan] a[href^="/registro.html"]')) && !(await hay(p, '[data-explorar] [data-ir="mensajes"]')), "en Explorar ve qué más hay y cómo pedirlo");
    await p.click('[aria-label="Volver al inicio"]'); await p.click("[data-practicar]"); await p.waitForSelector("[data-btn]"); await foto(p, "3-practica");
    ok(await hay(p, "[data-btn]"), "practica sin cuenta");
    await p.reload(); await p.waitForSelector("[data-inicio]"); ok(true, "al volver sigue probando");
    ok((await p.evaluate(() => window.__USOS.length)) === 0 && (await p.evaluate(() => !window.__medir && !window.__PROG && !window.__MSG)), "probar no toca la base: " + (await p.evaluate(() => window.__USOS.join())));
   
    await p.click('[data-cuenta-visita] > button'); await foto(p, "4-cuenta"); await p.click("[data-visita-salir]"); await p.waitForSelector("[data-presentacion]"); ok(true, "Salir vuelve a la portada");
    ok(errores.length === 0, "sin errores: " + errores.join(" | ")); await ctx.close();
  }),
  caso("con cuenta", async () => {
    const { ctx, p } = await abrir({}, { antes: () => localStorage.setItem("bandomaps_con_cuenta", "1") });
    await p.waitForSelector("#pMail"); ok(!(await hay(p, "[data-presentacion]")), "donde ya entró alguien con cuenta se abre directo en Entrar");
    await p.click("[data-volver-presentacion]"); await p.waitForSelector("[data-presentacion]"); await p.click("[data-ya-tengo]"); await p.waitForSelector("#pMail"); ok(true, "de Entrar a la portada y vuelta"); await ctx.close();
  }),
  caso("espera", async () => {
    const { ctx, p, errores } = await abrir({ uid: "pide", bd: PIDE });
    await p.waitForSelector('[data-invitacion="pendiente"]'); await foto(p, "5-espera");
    ok(!(await hay(p, "[data-pedir-alumno]")) && (await p.evaluate(() => window.__NIVEL.id)) === "intermedio", "quien pidió sigue probando, con el nivel que eligió");
    await p.click("[data-escribir-admin]"); await p.waitForSelector("[data-hilo-texto]");
    ok(!(await hay(p, "[data-hilo-foto]")) && !(await hay(p, "[data-hilo-grabar]")), "mientras espera, la charla es sólo texto");
    await p.fill("[data-hilo-texto]", "Hola, quiero empezar"); await p.click("[data-hilo-enviar]"); await p.waitForSelector('[data-mensaje="mio"]'); await foto(p, "6-charla");
    const c = await p.evaluate(() => window.__BD["chats/pide"]); ok(c && c.alumno === "pide" && c.docente === "", "su mensaje llega a los administradores");
    ok(!(await p.evaluate(() => window.__USOS.some((x) => x.includes("progreso/")))), "no guarda avance hasta ser alumno");
    await p.evaluate(() => { window.__BD["usuarios/pide"] = { ...window.__BD["usuarios/pide"], activo: true, pidio: "", docente: "profe" }; window.__avisa(); }); await p.waitForSelector("[data-cuenta-alumno]"); await p.waitForSelector("[data-inicio]");
    ok(!(await hay(p, "[data-invitacion]")) && (await hay(p, '[data-ir="tareas"]')), "al aprobarlo pasa a ser alumno sin volver a entrar"); ok(errores.length === 0, "sin errores: " + errores.join(" | ")); await ctx.close();
  }),
  caso("espera, reglas anteriores", async () => {
    const { ctx, p } = await abrir({ uid: "pide", bd: PIDE, reglasViejas: true });
    await p.waitForSelector('[data-invitacion="pendiente"]'); await p.waitForTimeout(400);
    ok(!(await hay(p, "[data-escribir-admin]")) && !(await hay(p, '[data-ir="mensajes"]')), "si la base todavía no lo permite, no se le ofrece escribir"); await ctx.close();
  }),
  caso("administrador", async () => {
    const bd = { ...PIDE, "usuarios/admin": { nombre: "Admin", rol: "admin", activo: true, mail: "a@ejemplo.invalid" }, "usuarios/profe": { nombre: "Profe", rol: "docente", activo: true, mail: "p@ejemplo.invalid" }, "usuarios/ana": { nombre: "Ana", rol: "alumno", activo: true, docente: "profe", mail: "n@ejemplo.invalid" },
      "chats/pide": { alumno: "pide", nombre: "Lucía", docente: "", ultimo: "Hola", ultimoDe: "pide", ultimoEn: 9, leidoAlumno: 9, leidoEquipo: 0 } };
    const { ctx, p, errores } = await abrir({ uid: "admin", bd });
    await p.waitForSelector('[data-aviso-sala="alumnos"]'); ok(!(await p.locator("[data-pedido]").count()), "al entrar, un punto en Personas le avisa que alguien pide entrar"); await p.click('[data-sala-nav="alumnos"]');
    await p.waitForSelector('[data-pedido="pide"]'); await foto(p, "7-pedido"); ok((await p.locator('[data-pedido="pide"]').innerText()).includes("Te escribió") && (await sinVuelo(p)), "el administrador ve arriba quién pide entrar y si escribió");
    await p.click("[data-charlar]"); await p.waitForSelector("[data-pedido-hilo] [data-hilo-texto]"); ok(true, "le escribe desde ahí"); await p.click("[data-charlar]");
    await p.selectOption("[data-pedido-profesor]", "profe"); await p.click("[data-aprobar]"); await p.waitForSelector('[data-alumno="pide"]');
    const [f, c] = await p.evaluate(() => [window.__BD["usuarios/pide"], window.__BD["chats/pide"]]);
    ok(f.activo === true && f.rol === "alumno" && f.pidio === "" && f.docente === "profe" && c.docente === "profe", "lo aprueba con su profesor, que recibe la conversación");
    await p.click('[data-sala-nav="practicar"]'); await p.waitForTimeout(500); ok(!(await p.locator('[data-aviso-sala="alumnos"]').count()), "aprobado, el punto se va"); await p.click('[data-sala-nav="alumnos"]'); await p.waitForSelector('[data-alumno="pide"]');
    ok(!(await hay(p, "[data-pedidos]")) && errores.length === 0, "el pedido desaparece, sin errores: " + errores.join(" | ")); await ctx.close();
  }),
  caso("profesor", async () => {
    const { ctx, p } = await abrir({ uid: "profe", bd: { ...PIDE, "usuarios/profe": { nombre: "Profe", rol: "docente", activo: true, mail: "p@ejemplo.invalid" } } });
    await p.waitForSelector("[data-invitar]"); ok(!(await hay(p, "[data-pedidos]")), "el profesor invita a los suyos y no ve los pedidos");
    await p.goto(origen + "/usuarios.html"); await p.waitForSelector("#iMail"); await p.fill("#iMail", "nuevo@ejemplo.invalid"); await p.click("#bInvitar"); await p.waitForFunction(() => window.__BD["invitaciones/nuevo@ejemplo.invalid"]);
    ok((await p.evaluate(() => window.__BD["invitaciones/nuevo@ejemplo.invalid"].docente)) === "profe" && !(await p.locator("#dProfe").isVisible()), "su invitado queda con él"); await ctx.close();
  }),
  ...[false, true].map((reglasViejas) => caso("registro", async () => {
    const { ctx, p } = await abrir({ reglasViejas, bd: { "invitaciones/nuevo@ejemplo.invalid": { rol: "alumno", docente: "profe" } } }, { ruta: "/registro.html" });
    await p.waitForFunction(() => window.__USOS); if (!reglasViejas) await foto(p, "8-registro");
    await p.fill("#nombre", "Nueva"); await p.fill("#mail", "nuevo@ejemplo.invalid"); await p.fill("#clave", "12345678"); await p.fill("#clave2", "12345678"); await p.click("#bCuenta");
    ok((await p.locator("#msg").innerText()).includes("Falta marcar"), "no se crea la cuenta sin aceptar qué se guarda");
    await p.check("#acepto"); await p.click("#bCuenta"); await p.waitForSelector("#sListo:not(.oculto)"); const f = await p.evaluate(() => window.__BD["usuarios/nueva"]);
    ok(f.activo === true && (reglasViejas ? !("acepto" in f) : f.docente === "profe" && f.acepto > 0), reglasViejas ? "con las reglas anteriores el registro sigue andando" : "el invitado entra directo, con su profesor"); await ctx.close();
  })),
  caso("registro sin invitación", async () => {
    const { ctx, p } = await abrir({}, { ruta: "/registro.html" });
    await p.waitForFunction(() => window.__USOS); await p.fill("#nombre", "Nueva"); await p.fill("#mail", "otra@ejemplo.invalid"); await p.fill("#clave", "12345678"); await p.fill("#clave2", "12345678"); await p.check("#acepto"); await p.click("#bCuenta");
    await p.waitForSelector("#sPendiente:not(.oculto)"); const f = await p.evaluate(() => window.__BD["usuarios/nueva"]);
    ok(f.activo === false && f.pidio === "alumno" && f.rol === "alumno", "sin invitación queda un pedido de alumno, inactivo"); await ctx.close();
  }),
]);
await nav.close(); s.close(); fs.rmSync(dist, { recursive: true, force: true });
console.log(`visita: ${bien} pasadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
