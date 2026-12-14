// pruebas/cancion-pantalla.mjs — la pantalla de Canciones del bandoneón con navegador de verdad (fuelle-2 y escucha-1, 10-dic-2026). Corre en el chat de Claude: node pruebas/cancion-pantalla.mjs
// Cuida: el cartel GRANDE del fuelle (ABRIENDO / CERRANDO) y que siga en «Sólo teclado»; el editor del fuelle (cambiar una nota, volver al automático, y que lo fijado se guarde y se respete);
// la calibración del bandoneón con un micrófono FALSO (Chromium lee un .wav como si fuera el micrófono): la tecla marcada suena bien → pasa sola; suena otra → pregunta y se puede registrar;
// el final dice «desafinado» y deja elegir; y la escucha en vivo: una nota oída hace avanzar la canción en Espera como si se hubiera tocado la pantalla.
// Sin cuenta de verdad (como humo.mjs): un Firebase de mentira con un administrador; todo pedido a otro dominio se corta.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { preparar } from "../src/shared/bandoneon/cancion.js";
import { CANCIONES } from "../src/shared/bandoneon/canciones.js";
import { objetivosDe } from "../src/shared/bandoneon/afinacion.js";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let pasadas = 0, fallidas = 0;
const ok = (c, t) => { if (c) pasadas++; else { fallidas++; console.log("✖ " + t); } };
async function cargarPlaywright() {
  try { return (await import("playwright")).chromium; } catch (e) {}
  const g = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
  return createRequire(path.join(g, "x.js"))("playwright").chromium;
}
const FIREBASE_FALSO = `
const usuario = { uid: "humo", email: "humo@ejemplo.invalid", emailVerified: true };
const ficha = { activo: true, rol: "admin", nombre: "Humo", mail: "humo@ejemplo.invalid" };
export const VERSION = "humo";
export const firebaseConfig = {};
export const auth = {}; export const db = {};
export const A = { onAuthStateChanged: (_a, cb) => { setTimeout(() => cb(usuario), 0); return () => {}; }, signOut: async () => {} };
export const F = {
  doc: (...p) => ({ ruta: p.slice(1).join("/") }),
  onSnapshot: (ref, ok) => { setTimeout(() => ok({ exists: () => ref.ruta.startsWith("usuarios/"), data: () => ficha }), 0); return () => {}; },
  getDoc: async () => ({ exists: () => false, data: () => ({}) }),
  setDoc: async () => {}, increment: (n) => n, collection: () => ({}), getDocs: async () => ({ docs: [], forEach() {} }),
  query: () => ({}), where: () => ({}),
};
export async function cargarFirebase() { return true; }
`;
// El azar con semilla: el Entrenador sortea preguntas, y sin esto cada corrida dibuja otra cosa
const SEMILLA = `(() => { let s = 123456789; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();`;

const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
function servir(dir) {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
      const f = path.join(dir, p);
      if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end("no"); return; }
      r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
    }).listen(0, "127.0.0.1", () => ok(s));
  });
}


// ── Un micrófono falso: un .wav que Chromium repite como si fuera el micrófono. Una nota de lengüeta (con armónicos) que suena `on` segundos y calla `off`, en bucle ──
const SR = 48000;
function wavDeNota(midi, on, off, ciclos, desafinado = 0) {
  const f = 440 * Math.pow(2, (midi - 69) / 12) * Math.pow(2, desafinado / 1200), n = Math.round(SR * (on + off)), buf = Buffer.alloc(44 + 2 * n * ciclos);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + 2 * n * ciclos, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(2 * n * ciclos, 40);
  for (let c = 0; c < ciclos; c++) for (let i = 0; i < n; i++) {
    const t = i / SR; let v = 0;
    if (t < on) for (let h = 1; h <= 5; h++) v += (0.12 / h) * Math.sin(2 * Math.PI * f * h * t);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32000), 44 + 2 * (c * n + i));
  }
  return buf;
}

const salida = fs.mkdtempSync(path.join(os.tmpdir(), "cancion-dist-"));
console.log("• compilando…");
try { execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", salida, "--logLevel", "error"], { cwd: raiz, stdio: "inherit" }); }
catch (e) { console.log("✖ vite build falló."); process.exit(1); }
const server = await servir(salida), origen = `http://127.0.0.1:${server.address().port}`, chromium = await cargarPlaywright();

const L = DEFS_L.map((b) => ({ ...b })), R = DEFS_R.map((b) => ({ ...b }));
const cum = CANCIONES[0], { prep } = preparar(cum, L, R), obj = objetivosDe(prep), primera = prep.notas[0], segunda = obj.find((o) => o.midi !== primera.midi);
ok(!!segunda, "la canción de prueba tiene al menos dos notas distintas");

async function abrir(nav, errores) {
  const ctx = await nav.newContext({ viewport: { width: 900, height: 700 }, permissions: ["microphone"] });
  await ctx.addInitScript(SEMILLA);
  await ctx.route("**/*", (ruta) => {
    const u = new URL(ruta.request().url());
    if (u.origin !== origen) return ruta.abort();
    if (u.pathname === "/cuenta/firebase.js") return ruta.fulfill({ contentType: "text/javascript", body: FIREBASE_FALSO });
    return ruta.continue();
  });
  const pag = await ctx.newPage();
  pag.on("pageerror", (e) => errores.push("error de la página: " + e.message));
  pag.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errores.push("consola: " + m.text()); });
  await pag.goto(origen, { waitUntil: "load" });
  await pag.waitForSelector(".nav-item", { timeout: 15000 });
  await pag.evaluate(() => { const el = [...document.querySelectorAll(".nav-item")].find((x) => /Canciones/.test(x.innerText || "")); el && el.click(); });
  await pag.waitForSelector("[data-cancion]", { timeout: 10000 }).catch(async (e) => { console.log("ERR:", errores, "TXT:", (await pag.evaluate(() => document.body.innerText)).slice(0, 400), await pag.evaluate(() => [...document.querySelectorAll(".nav-item")].map((x) => x.innerText).join("|"))); throw e; });
  return { ctx, pag };
}
const espera = (pag, sel, ms = 8000) => pag.waitForSelector(sel, { timeout: ms }).then(() => true).catch(() => false);
// mandos-1: las opciones están en la hoja «⚙ Configuración» de la esquina de arriba a la izquierda
const abrirOpciones = async (pag) => { await pag.click('[data-abre-hoja="config"]'); await pag.waitForSelector("[data-escucha-seccion]"); };

// ── A. Sin micrófono: el cartel y el editor del fuelle ──
{
  const errores = [], nav = await chromium.launch(), { ctx, pag } = await abrir(nav, errores);
  const cartel = () => pag.evaluate(() => { const e = document.querySelector("[data-cartel-fuelle]"); return e ? e.getAttribute("data-cartel-fuelle") : null; });
  ok((await cartel()) === primera.fuelle, `el cartel grande dice el fuelle de la primera nota (${primera.fuelle})`);
  const txt = await pag.evaluate(() => document.querySelector("[data-cartel-fuelle]").innerText);
  ok(/ABRIENDO|CERRANDO/.test(txt), "el cartel dice ABRIENDO o CERRANDO en grande: " + txt);
  const tam = await pag.evaluate(() => { const r = document.querySelector("[data-cartel-fuelle]").getBoundingClientRect(); return { w: r.width, h: r.height }; });
  ok(tam.w > 200 && tam.h > 40, `el cartel es grande (${Math.round(tam.w)}×${Math.round(tam.h)})`);
  await abrirOpciones(pag); await pag.click("[data-editar-fuelle]");
  ok(await espera(pag, "[data-editor-fuelle]"), "se abre el editor del fuelle");
  const fuelles = () => pag.evaluate(() => [...document.querySelectorAll("[data-nota-fuelle]")].map((e) => e.getAttribute("data-fuelle")));
  const antes = await fuelles(); ok(antes.length === prep.notas.length, "una ficha por nota: " + antes.length);
  ok(antes.join() === prep.notas.map((n) => n.fuelle).join(), "las fichas muestran el fuelle automático");
  // elegir una nota del medio de una corrida y cambiarla sola
  const i = prep.notas.findIndex((n, k) => k > 1 && k < prep.notas.length - 2 && n.fuelle === prep.notas[k - 1].fuelle && n.fuelle === prep.notas[k + 1].fuelle);
  await pag.click(`[data-nota-fuelle="${i}"]`); ok(await espera(pag, "[data-acciones-fuelle]"), "al tocar una ficha aparecen las acciones");
  await pag.click('[data-accion="una"]'); await pag.waitForTimeout(200);
  const aviso = await pag.evaluate(() => { const a = document.querySelector('[role="alert"]'); return a ? a.innerText : ""; }), despues = await fuelles();
  if (aviso) ok(/no se puede/.test(aviso) && despues.join() === antes.join(), "si esa nota no se puede tocar así, lo dice y no cambia nada");
  else { ok(despues[i] !== antes[i], "la nota cambió de dirección"); ok(despues.filter((f, k) => f !== antes[k]).length === 1, "y sólo esa nota"); }
  const guardado = await pag.evaluate(() => JSON.parse(localStorage.getItem("bandomaps_cancion") || "{}").fuelleFijos);
  ok(aviso ? true : !!guardado && Object.keys(guardado).length === 1, "lo fijado se guarda en el aparato");
  if (!aviso) {
    await pag.click('[data-accion="auto"]'); await pag.waitForTimeout(200);
    ok((await fuelles()).join() === antes.join(), "«Volver al fuelle automático» deja todo como estaba");
  }
  await pag.click("text=✕ Listo"); await pag.waitForTimeout(200);
  ok(!(await pag.$("[data-hoja]")) && (await cartel()) === primera.fuelle, "sin hojas abiertas queda sólo el teclado, y el cartel del fuelle sigue a la vista");
  ok((await pag.$$("[data-abre-hoja]")).length === 2 && !!(await pag.$('[aria-label="Salir de las canciones"]')) && !!(await pag.$("[data-play-grande]")), "en las esquinas: ← y ⚙ de un lado, ⏱ y ▶ del otro; y el ▶ grande en el medio");
  // los tres modos del fuelle, bien grandes
  await abrirOpciones(pag);
  ok((await pag.$$("[data-fuelle-solo]")).length === 3, "la configuración trae los tres modos del fuelle: sólo abriendo, sólo cerrando y abrir y cerrar");
  const alto = await pag.evaluate(() => document.querySelector('[data-fuelle-solo="abre"]').getBoundingClientRect().height);
  ok(alto >= 60, `y son grandes (${Math.round(alto)} px de alto)`);
  const libre = await pag.evaluate(() => [...document.querySelectorAll("[data-fuelle-solo]")].filter((b) => !b.disabled && b.getAttribute("aria-checked") !== "true").map((b) => b.getAttribute("data-fuelle-solo"))[0]);
  if (libre) {
    await pag.click(`[data-fuelle-solo="${libre}"]`); await pag.waitForTimeout(200);
    ok(await pag.getAttribute(`[data-fuelle-solo="${libre}"]`, "aria-checked") === "true" && JSON.parse(await pag.evaluate(() => localStorage.getItem("bandomaps_cancion"))).fuelle === libre, `elegir «${libre}» queda marcado y guardado`);
    await pag.click('[data-fuelle-solo="auto"]'); await pag.waitForTimeout(200);
  }
  await pag.mouse.click(pag.viewportSize().width - 20, pag.viewportSize().height / 2); await pag.waitForTimeout(200);
  ok(!(await pag.$("[data-hoja]")), "un toque afuera de la hoja la cierra");
  await pag.click('[data-abre-hoja="tiempo"]');
  ok(await espera(pag, '[data-hoja="tiempo"]') && !!(await pag.$("[data-modo-cancion]")), "⏱ abre la hoja de tiempo y reproducción (modo, velocidad)");
  await pag.click('[data-hoja="tiempo"] [aria-label="Cerrar"]');
  ok(!errores.length, "sin errores en la consola: " + errores.join(" | "));
  await ctx.close(); await nav.close();
}

// ── B. Con micrófono: calibración y escucha ──
const wav = (f, midi, on, off, ciclos, des) => { const p = path.join(salida, f); fs.writeFileSync(p, wavDeNota(midi, on, off, ciclos, des)); return p; };
const lanzar = (archivo) => chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-audio-capture=" + archivo, "--autoplay-policy=no-user-gesture-required"] });
{
  const errores = [], nav = await lanzar(wav("primera.wav", primera.midi, 3.2, 1, 6)), { ctx, pag } = await abrir(nav, errores);
  await abrirOpciones(pag); await pag.click('[data-calibrar="cancion"]');
  ok(await espera(pag, "[data-calibracion]"), "empieza la calibración");
  const estado = () => pag.evaluate(() => { const e = document.querySelector("[data-calibracion]"); return e ? e.getAttribute("data-calibracion") : null; });
  const lit = await pag.evaluate(() => [...document.querySelectorAll('[data-btn][data-estado="pide"]')].map((e) => e.getAttribute("data-btn")));
  ok(lit.length === 1 && lit[0] === obj[0].id, "la botonera marca la tecla que hay que tocar: " + lit.join());
  ok(await espera(pag, '[data-calibracion="bien"]', 12000), "suena la nota pedida → ✓");
  await pag.waitForTimeout(2500);
  ok(await pag.evaluate(() => document.querySelector("[data-calibracion]").getAttribute("data-calibracion") === "bien" && !!document.querySelector("[data-seguir]")), "calib-3: se queda en el ✓ hasta que la persona confirme (no pasa sola)");
  await pag.click("[data-seguir]");
  ok(await espera(pag, '[data-calibracion="espera"]', 6000), "«Siguiente» sigue con la tecla siguiente");
  if (obj[1] && obj[1].midi !== primera.midi && Math.abs(obj[1].midi - primera.midi) !== 12) {
    ok(await espera(pag, '[data-calibracion="otra"]', 15000), "si suena OTRA nota, pregunta qué hacer");
    const pregunta = await pag.evaluate(() => document.querySelector('[data-calibracion="otra"]').innerText);
    ok(/Escuché/.test(pregunta) && /tendría que sonar/.test(pregunta), "dice qué escuchó y qué esperaba");
    const celeste = await pag.evaluate(() => [...document.querySelectorAll('[data-btn][data-estado="oye"]')].map((e) => e.getAttribute("data-btn")));
    ok(celeste.length > 0 && !celeste.includes(obj[1].id), "calib-2: mientras calibra, la tecla que de verdad suena se ilumina en celeste (no la pedida): " + celeste.join());
    await pag.click('[data-otra="registrar"]'); await pag.waitForTimeout(300);
    ok((await estado()) !== "otra", "«registrar» pasa a la siguiente");
  }
  for (let k = 0; k < obj.length + 2 && (await estado()) !== "fin"; k++) { await pag.evaluate(() => { const b = [...document.querySelectorAll("[data-calibracion] button")].find((x) => /Saltear/.test(x.innerText)); b && b.click(); }); await pag.waitForTimeout(60); }
  ok((await estado()) === "fin", "al final muestra el resumen");
  const fin = await pag.evaluate(() => document.querySelector('[data-calibracion="fin"]').innerText);
  ok(/desafinado/.test(fin) || /afinado/.test(fin), "dice si el bandoneón está afinado: " + fin.slice(0, 60));
  const hayAjustar = await pag.$('[data-fin="ajustar"]'); if (hayAjustar) await pag.click('[data-fin="ajustar"]'); else await pag.click('[data-fin="seguir"]');
  await pag.waitForTimeout(300);
  const reg = await pag.evaluate(() => JSON.parse(localStorage.getItem("bandomaps_afinacion") || "{}"));
  ok(reg.reg && reg.reg[obj[0].clave] && reg.reg[obj[0].clave].midi === obj[0].midi, "la tecla que sonó bien quedó registrada en el aparato");
  ok(Math.abs(reg.reg[obj[0].clave].cents) < 15, `con su desafinación medida (${reg.reg[obj[0].clave].cents} ¢)`);
  ok(!errores.length, "sin errores (calibración): " + errores.join(" | "));
  await ctx.close(); await nav.close();
}
{
  const errores = [], nav = await lanzar(wav("primera2.wav", primera.midi, 3.2, 1, 12)), { ctx, pag } = await abrir(nav, errores);
  await abrirOpciones(pag); await pag.click("[data-escucha-toggle]");
  ok(await espera(pag, "[data-escucha-estado]"), "con «Escuchar mi bandoneón» se ve qué oye");
  ok(await espera(pag, "[data-medidor]"), "calib-4: y el medidor de lo que oye el micrófono, con su umbral");
  let ancho = 0; for (let k = 0; k < 30 && ancho < 5; k++) { await pag.waitForTimeout(200); ancho = await pag.evaluate(() => parseFloat((document.querySelector("[data-nivel]") || { style: { width: "0" } }).style.width) || 0); }
  ok(ancho >= 5, "la barra se mueve con lo que suena (" + ancho.toFixed(0) + " %)");
  await pag.evaluate(() => { const r = document.querySelector("[data-umbral]"); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(r, "60"); r.dispatchEvent(new Event("input", { bubbles: true })); });
  await pag.waitForTimeout(150);
  ok(await pag.evaluate(() => JSON.parse(localStorage.getItem("bandomaps_escucha") || "{}").umbral === 60), "mover el umbral lo guarda en el aparato");
  await pag.evaluate(() => { const r = document.querySelector("[data-umbral]"); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(r, "35"); r.dispatchEvent(new Event("input", { bubbles: true })); });
  await pag.waitForTimeout(150);
  await pag.click('[data-hoja="config"] [aria-label="Cerrar"]'); await pag.waitForTimeout(150);
  await pag.waitForSelector("[data-play-grande]", { timeout: 5000 });
  await pag.click("[data-play-grande]");
  const hechas = () => pag.evaluate(() => Number((document.querySelector('[role="progressbar"]') || { getAttribute: () => 0 }).getAttribute("aria-valuenow")));
  let avanzo = false; for (let k = 0; k < 60 && !avanzo; k++) { await pag.waitForTimeout(250); avanzo = (await hechas()) >= 1; }
  ok(avanzo, "la nota que suena en el micrófono hace avanzar la canción (Espera) como tocar la pantalla");
  const sonoPantalla = await pag.evaluate(() => { const b = document.querySelector("[data-btn]"); return !!b; });
  ok(sonoPantalla, "la botonera sigue a la vista");
  // latencia-1: la medición del retraso del micrófono se abre desde las opciones, arranca (pide el micrófono, hace sonar los pitidos) y se puede cancelar
  await abrirOpciones(pag); await pag.click("[data-medir-abrir]");
  ok(await espera(pag, '[role="dialog"][data-medir-micro]'), "📏 abre «Medir el retraso del micrófono»");
  await pag.click("[data-medir-empezar]");
  let va = false; for (let k = 0; k < 20 && !va; k++) { await pag.waitForTimeout(200); va = await pag.evaluate(() => /Pitido \d de 6/.test((document.querySelector("[data-medir-micro] [role=status]") || {}).textContent || "")); }
  ok(va, "al empezar cuenta los pitidos");
  await pag.click("[data-medir-micro] button"); await pag.waitForTimeout(200);
  ok(!!(await pag.$("[data-medir-empezar]")), "Cancelar vuelve al principio");
  await pag.click('[data-medir-micro] button:has-text("Cerrar")'); await pag.waitForTimeout(150);
  ok(!(await pag.$("[data-medir-micro]")), "y Cerrar la saca");
  ok(!errores.length, "sin errores (escucha): " + errores.join(" | "));
  await ctx.close(); await nav.close();
}
// ── calib-2: probar el teclado con el micrófono: la tecla que suena se ilumina, y se corrige tocando la de verdad ──
{
  const errores = [], nav = await lanzar(wav("probar.wav", primera.midi, 3.5, 0.5, 8)), { ctx, pag } = await abrir(nav, errores);
  await abrirOpciones(pag); await pag.click("[data-probar-abrir]");
  ok(await espera(pag, "[data-probar]"), "🎹 abre «Probar el teclado» con el teclado a la vista");
  await pag.click(`[data-probar-fuelle="${primera.fuelle}"]`);
  const oye = () => pag.evaluate(() => [...document.querySelectorAll('[data-btn][data-estado="oye"]')].map((e) => e.getAttribute("data-btn")));
  let ids = []; for (let k = 0; k < 40 && !ids.length; k++) { await pag.waitForTimeout(200); ids = await oye(); }
  ok(ids.includes(primera.id), `lo que suena ilumina su tecla en celeste (${ids.join()} · esperaba ${primera.id})`);
  ok(/Oigo/.test(await pag.evaluate(() => document.querySelector("[data-probar-estado]").innerText)), "y dice qué nota oye");
  const otra = await pag.evaluate((no) => { const b = [...document.querySelectorAll("[data-btn]")].find((e) => !no.includes(e.getAttribute("data-btn")) && !e.getAttribute("data-estado")); return b && b.getAttribute("data-btn"); }, ids);
  await pag.click(`[data-btn="${otra}"]`); await pag.waitForTimeout(150);
  ok(/Corregida/.test(await pag.evaluate(() => (document.querySelector("[data-probar-aviso]") || {}).innerText || "")), "tocar en la pantalla la tecla que se está tocando la corrige");
  let ahora = []; for (let k = 0; k < 40 && !ahora.includes(otra); k++) { await pag.waitForTimeout(200); ahora = await oye(); }
  ok(ahora.includes(otra), "y desde ahí, lo que suena ilumina también la tecla corregida");
  await pag.click("[data-probar-guardar]"); await pag.waitForTimeout(200);
  const reg = await pag.evaluate(() => JSON.parse(localStorage.getItem("bandomaps_afinacion") || "{}"));
  ok(!(await pag.$("[data-probar]")) && reg.reg && reg.reg[`${otra}|${primera.fuelle}`] && reg.reg[`${otra}|${primera.fuelle}`].midi % 12 === primera.midi % 12, "«Guardar» deja la corrección en el aparato y cierra");
  ok(!errores.length, "sin errores (probar el teclado): " + errores.join(" | "));
  await ctx.close(); await nav.close();
}
// ── registrar-1: registrar tecla por tecla, tocándola en la pantalla (abriendo y después cerrando) ──
{
  const errores = [], nav = await lanzar(wav("registrar.wav", primera.midi, 3.2, 0.8, 10)), { ctx, pag } = await abrir(nav, errores);
  await abrirOpciones(pag); await pag.click("[data-registrar-abrir]");
  ok(await espera(pag, "[data-registrar]"), "🎚 abre «Registrar la afinación de mis teclas» con el teclado a la vista");
  await pag.click(`[data-btn="${primera.id}"]`);
  ok(await espera(pag, "[data-calibracion]"), "tocar una tecla en la pantalla empieza a registrarla");
  const lit0 = await pag.evaluate(() => [...document.querySelectorAll('[data-btn][data-estado="pide"]')].map((e) => e.getAttribute("data-btn")));
  ok(lit0.includes(primera.id), "la tecla tocada queda marcada como la que se registra");
  let vuelta = false; const vistos = new Set();
  for (let k = 0; k < 160 && !vuelta; k++) {
    await pag.waitForTimeout(250);
    const e = await pag.evaluate(() => { const c = document.querySelector("[data-calibracion]"); return c ? c.getAttribute("data-calibracion") : (document.querySelector("[data-registrar]") ? "VUELTA" : null); });
    if (e === "VUELTA") vuelta = true;
    else if (e === "otra") { vistos.add("otra"); await pag.click('[data-otra="registrar"]'); }
    else if (e === "bien") { vistos.add("bien"); await pag.click("[data-seguir]"); }
    else if (e) vistos.add(e);
  }
  ok(vuelta, "al registrar abriendo y cerrando vuelve a pedir otra tecla");
  ok(/1 de \d+ listas/i.test(await pag.evaluate(() => document.querySelector("[data-registrar]").innerText)), "y cuenta la tecla lista");
  ok(await pag.evaluate((id) => document.querySelector(`[data-btn="${id}"]`).getAttribute("data-estado") === "hecha", primera.id), "la tecla registrada se ve en verde");
  await pag.evaluate(() => { window.__CALLS = []; window.__CAL = { guardar: (a, o) => { window.__CALLS.push({ o, n: Object.keys(a.reg).length }); return Promise.resolve(); } }; });
  await pag.click("[data-registrar-guardar]"); await pag.waitForTimeout(200);
  const llamadas = await pag.evaluate(() => window.__CALLS);
  ok(llamadas.length === 1 && llamadas[0].o === "registrar" && llamadas[0].n >= 2, "al guardar, lo detectado se manda también a la cuenta (origen «registrar»)");
  await pag.evaluate(() => { window.__CALLS = []; });
  const reg = await pag.evaluate(() => JSON.parse(localStorage.getItem("bandomaps_afinacion") || "{}"));
  ok(!(await pag.$("[data-registrar]")) && reg.reg && reg.reg[`${primera.id}|abre`] && reg.reg[`${primera.id}|cierra`], "«Guardar» deja la tecla registrada abriendo y cerrando");
  ok(!errores.length, "sin errores (registrar teclas): " + errores.join(" | "));
  await ctx.close(); await nav.close();
}
server.close();
console.log(`${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
