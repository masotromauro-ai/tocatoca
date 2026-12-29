// pruebas/cancion-pantalla.mjs — la pantalla de Canciones del bandoneón con navegador de verdad (fuelle-2 y escucha-1, 10-dic-2026). Corre en el chat de Claude: node pruebas/cancion-pantalla.mjs
// Cuida: el cartel GRANDE del fuelle (ABRIENDO / CERRANDO) y que siga en «Sólo teclado»; el editor del fuelle (cambiar una nota, volver al automático, y que lo fijado se guarde y se respete);
// la calibración del bandoneón (calib-6: su pantalla propia, tecla por tecla) con un micrófono FALSO (Chromium lee un .wav como si fuera el micrófono): la ventana en vivo, el ✓ con «Siguiente», lo que suena otro, guardar;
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
import { compasDe, cuantosCompases } from "../src/shared/bandoneon/compases.js";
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
  onSnapshot: (ref, ok) => { setTimeout(() => ok({ exists: () => ref.ruta.startsWith("usuarios/"), data: () => ficha, docs: [], forEach() {} }), 0); return () => {}; },
  getDoc: async () => ({ exists: () => false, data: () => ({}) }),
  setDoc: async () => {}, increment: (n) => n, collection: () => ({}), getDocs: async () => ({ docs: [], forEach() {} }),
  query: () => ({}), where: () => ({}), limit: () => ({}), orderBy: () => ({}),
  writeBatch: () => ({ set() {}, commit: async () => {} }),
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
  await pag.click('[data-sala-nav="practicar"]', { timeout: 15000 }); await pag.waitForSelector(".nav-item", { state: "attached", timeout: 15000 });
  await pag.evaluate(() => { const el = [...document.querySelectorAll(".nav-item")].find((x) => /Canciones/.test(x.innerText || "")); el && el.click(); });
  await pag.waitForSelector("[data-cancion]", { timeout: 10000 }).catch(async (e) => { console.log("ERR:", errores, "TXT:", (await pag.evaluate(() => document.body.innerText)).slice(0, 400), await pag.evaluate(() => [...document.querySelectorAll(".nav-item")].map((x) => x.innerText).join("|"))); throw e; });
  return { ctx, pag };
}
const espera = (pag, sel, ms = 8000) => pag.waitForSelector(sel, { timeout: ms }).then(() => true).catch(() => false);
// mandos-3: lo de cada práctica está en el panel (a la vista, con la canción quieta); lo demás, en la hoja «Ajustes»
const abrirOpciones = async (pag) => { await pag.click('[data-abre-hoja="config"]'); await pag.waitForSelector("[data-escucha-seccion]"); };

const partes = [];   // cada parte abre su navegador: van a la vez
// ── A. Sin micrófono: el cartel y el editor del fuelle ──
partes.push((async () => {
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
  ok(!!(await pag.$('[data-esquina="izq"] [aria-label="Salir de las canciones"]')) && !!(await pag.$('[data-esquina="izq"] [data-elegir-cancion]')) && !!(await pag.$('[data-esquina="der"] [data-abre-hoja="config"]')), "arriba: ← y la canción de un lado, Ajustes del otro");
  ok(!!(await pag.$('[data-panel="abierto"] [data-play-grande]')) && (await pag.$$("[data-panel] [data-modo-cancion]")).length === 3 && !!(await pag.$("[data-panel] [data-que-toco]")), "mandos-3: quieta la canción, el panel trae el modo, qué toco y Empezar");
  const entra = await pag.evaluate(() => { const p = document.querySelector("[data-panel]"); return p.scrollHeight <= p.clientHeight + 1; }); ok(entra, "y entra entero, sin bajar");
  await pag.click("[data-plegar]"); ok(!(await pag.$("[data-modo-cancion]")) && !!(await pag.$("[data-play-grande]")), "se pliega para ver el teclado, y Empezar sigue"); await pag.click("[data-plegar]");
  // el fuelle a un toque: en el panel, y el automático al lado del cartel
  const marcado = () => pag.evaluate(() => document.querySelector('[data-fuelle-solo][aria-checked="true"]').getAttribute("data-fuelle-solo")), guardadoF = () => pag.evaluate(() => JSON.parse(localStorage.getItem("bandomaps_cancion")).fuelle);
  ok((await pag.$$("[data-panel] [data-fuelle-solo]")).length === 3 && (await marcado()) === "auto", "fuelle-5: abriendo, automático y cerrando están en el panel, con el automático puesto");
  const libre = await pag.evaluate(() => [...document.querySelectorAll("[data-fuelle-solo]")].filter((b) => !b.disabled).map((b) => b.getAttribute("data-fuelle-solo")).filter((v) => v !== "auto"));
  ok(libre.length === 2, "esta canción se puede tocar en las dos direcciones: " + libre);
  for (const v of libre) { await pag.click(`[data-fuelle-solo="${v}"]`); await pag.waitForTimeout(120); ok((await marcado()) === v && (await cartel()) === v && (await guardadoF()) === v, `un toque en «${v}» lo pone, se ve en el cartel y queda guardado`); }
  const auto = () => pag.getAttribute("[data-fuelle-auto]", "aria-pressed");
  ok((await auto()) === "false", "sin automático, su icono se ve apagado"); await pag.click("[data-fuelle-auto]"); await pag.waitForTimeout(120);
  ok((await auto()) === "true" && (await marcado()) === "auto", "y un toque lo prende");
  // sonando: el automático se apaga y el fuelle se da vuelta sin parar la canción
  await pag.click('[data-modo-cancion="ver"]'); await pag.click("[data-play-grande]"); await pag.waitForTimeout(4200);
  ok(!(await pag.$("[data-panel]")) && !(await pag.$("[data-elegir-cancion]")), "sonando no hay panel: queda el teclado");
  const est = () => pag.evaluate(() => ({ fase: document.querySelector("[data-cancion]").dataset.cancion, n: Number(document.querySelector('[role="progressbar"]').getAttribute("aria-valuenow")) })), e0 = await est(), c0 = await cartel();
  const apoya = (sel) => pag.evaluate((sel) => document.querySelector(sel).dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 9, button: 0 })), sel);   // sólo se apoya el dedo: no hay click
  await apoya("[data-fuelle-auto]"); await pag.waitForTimeout(60); ok((await auto()) === "false" && (await cartel()) === c0, "sonando, apagar el automático deja el fuelle como está");
  await apoya("[data-cartel-fuelle]"); await pag.waitForTimeout(60); const c1 = await cartel(); ok(c1 !== c0, "y el cartel lo da vuelta al apoyar el dedo");
  await pag.waitForTimeout(3500); const e1 = await est(); ok(e1.fase === "va" && e1.n >= e0.n && e0.n > 0 && (await cartel()) === c1, `la canción no vuelve a empezar (${e0.n} → ${e1.n}) y a mano el fuelle ya no cambia solo`);
  await apoya("[data-fuelle-auto]"); await pag.waitForTimeout(150); ok((await auto()) === "true" && (await est()).fase === "va" && (await est()).n >= e1.n, "se vuelve al automático sin parar");
  await pag.click('[data-play="va"]'); ok(await espera(pag, '[data-play-grande="pausa"]'), "la pausa trae el panel, con «Seguir»");
  await pag.click('[data-abre-hoja="config"]'); await pag.waitForTimeout(250); await pag.mouse.click(20, pag.viewportSize().height / 2); await pag.waitForTimeout(200);
  ok(!(await pag.$("[data-hoja]")), "un toque afuera de la hoja la cierra");
  ok(!errores.length, "sin errores en la consola: " + errores.join(" | "));
  await ctx.close(); await nav.close();
})());

// ── A2. compases-1: una vuelta en Ritmo dice qué compases costaron y ofrece repetirlos ──
partes.push((async () => {
  const errores = [], nav = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] }), { ctx, pag } = await abrir(nav, errores);
  const total = () => pag.getAttribute('[role="progressbar"]', "aria-valuemax");
  // un alumno de mentira: toca cada nota cuando la canción la pide, menos las que se le dice que pierda
  const tocar = (ids, pierde = []) => pag.evaluate(([ids, pierde]) => {
    clearInterval(window.__al); let j = 0;
    window.__al = setInterval(() => {
      if (document.querySelector("[data-cancion]").dataset.cancion !== "va") { j = 0; return; }
      while (pierde.includes(j)) j++;
      const b = document.querySelector(`[data-btn="${ids[j]}"][data-estado="pide"]`); if (!b || window.__ocupado) return;
      j++; window.__ocupado = true;   // se enciende un poco antes de su tiempo: se espera, para tocarla justa
      setTimeout(() => { b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 7, button: 0 })); }, 200);
      setTimeout(() => { b.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7 })); window.__ocupado = false; }, 260);
    }, 15);
  }, [ids, pierde]);
  const foto = async (n) => { if (process.env.FOTOS) await pag.screenshot({ path: path.join(process.env.FOTOS, n + ".png") }); };
  await pag.evaluate(() => { window.__GUARDADO = []; window.__PROG.guardar = async (c) => { window.__GUARDADO.push(c); }; });
  const guardado = async () => { const l = await pag.evaluate(() => window.__GUARDADO); return l.map((x) => x.cuestan[cum.id].tramos.map((t) => t.desde + "-" + t.hasta).join()); };
  await pag.click('[data-modo-cancion="ritmo"]'); await pag.click("[data-grabarme]");
  for (let k = 0; k < 5; k++) await pag.click('[aria-label="Más rápido"]');
  await pag.click("[data-que-toco]"); ok((await pag.$$("[data-compas]")).length === cuantosCompases(cum), "«Qué toco» muestra todos los compases para elegir");
  await pag.click("[data-que-listo]");
  const nCompas = (i) => compasDe(prep.compas, prep.notas[i].t);
  const pierde = prep.notas.map((_, i) => i).filter((i) => nCompas(i) === 5 || nCompas(i) === 6);
  await tocar(prep.notas.map((n) => n.id), pierde); await pag.click("[data-play-grande]");
  ok(await espera(pag, "[data-lo-que-costo]", 60000), "al terminar en Ritmo dice qué costó");
  const tramo = (await pag.getAttribute("[data-repetir]", "data-repetir", { timeout: 2000 }).catch(() => "")) || "", [d, h] = tramo.split("-").map(Number);
  ok(d <= 5 && d >= 4 && h === 6, "y son los compases que se fallaron: " + tramo);
  ok(!!(await pag.$("[data-pasaje]")), "con el pasaje, de una nota a la otra");
  await foto("costo");
  ok((await guardado()).join("|") === tramo, "lo que costó queda en la cuenta, una sola vez: " + (await guardado()).join("|"));
  ok(await espera(pag, '[data-tomas="1"]', 5000), "Grabarme: al terminar se puede escuchar"); await pag.click('[data-toma="0"]'); ok(await espera(pag, '[data-toma="0"][aria-pressed="true"]', 3000), "y suena");
  await pag.click("[data-repetir]"); await pag.waitForTimeout(200);
  const ids = prep.notas.filter((_, i) => nCompas(i) >= d && nCompas(i) <= h).map((n) => n.id);
  ok((await total()) === String(ids.length), `«Repetir» deja sólo esas notas (${ids.length})`);
  await tocar(ids); await pag.click("[data-play-grande]");
  ok(await espera(pag, "[data-entre]", 25000), "una vuelta limpia arranca otra sola");
  ok(await espera(pag, "[data-entera]", 25000), "con dos limpias para y ofrece la canción entera");
  ok(/ya sale/.test(await pag.innerText("[data-cancion]")), "y dice que ese tramo ya sale");
  await pag.click("[data-entera]"); await pag.waitForTimeout(200);
  ok((await total()) === String(prep.notas.length), "la canción vuelve entera");
  ok(!!(await pag.$('[data-panel] [data-tomas="2"]')), "quedan la última grabación y la anterior"); await pag.click("[data-tomas-borrar]"); ok(!(await pag.$("[data-tomas]")), "y se borran"); await pag.click("[data-grabarme]");
  await pag.click("[data-que-toco]"); ok(!(await pag.$("[data-costo]")) && (await guardado())[1] === "", "el tramo que ya sale deja de estar marcado, también en la cuenta");
  await pag.click('[data-compas="2"]'); await pag.click('[data-compas="4"]');
  ok(/2 a 4/.test(await pag.innerText("[data-tramo]")), "a mano: se toca el primero y el último");
  await foto("elegir");
  await pag.click("[data-que-listo]"); ok(/ompases 2 a 4/.test(await pag.innerText("[data-que-toco]")), "y el panel lo dice"); await pag.evaluate(() => clearInterval(window.__al));
  await pag.click("[data-play-grande]"); await pag.waitForTimeout(300); await pag.click('[data-play="va"]');
  ok((await pag.getAttribute("[data-cancion]", "data-cancion")) === "pausa", "repitiendo, la pausa anda igual");
  // hoja-1: el teclado para imprimir
  await pag.click('[aria-label="Salir de las canciones"]'); await pag.waitForTimeout(300);
  await pag.evaluate(() => { const el = [...document.querySelectorAll(".nav-item")].find((x) => /Bandoneón/.test(x.innerText || "")); el && el.click(); });
  ok(await espera(pag, "[data-hojas-abrir]"), "la pestaña Bandoneón ofrece «Imprimir»");
  await pag.click("[data-hojas-abrir]");
  ok((await pag.$$("[data-hoja-teclado]")).length === 4 && (await pag.$$("[data-hoja-teclado] circle")).length === 2 * (L.length + R.length), "cuatro hojas, con todos los botones");
  const pdf = await pag.pdf({ preferCSSPageSize: true, printBackground: true });
  if (process.env.FOTOS) fs.writeFileSync(path.join(process.env.FOTOS, "teclado.pdf"), pdf);
  const paginas = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  ok(paginas === 4, "en papel salen cuatro páginas justas: " + paginas);
  ok(!errores.length, "sin errores (compases): " + errores.join(" | "));
  await ctx.close(); await nav.close();
})());

// ── B. Con micrófono: calibración y escucha ──
const wav = (f, midi, on, off, ciclos, des) => { const p = path.join(salida, f); fs.writeFileSync(p, wavDeNota(midi, on, off, ciclos, des)); return p; };
const lanzar = (archivo) => chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-audio-capture=" + archivo, "--autoplay-policy=no-user-gesture-required"] });
partes.push((async () => {
  // calib-6: la ÚNICA calibración vive en su pantalla («Calibrar mi bandoneón»): tecla por tecla, con la ventana que dice qué tecla suena
  const errores = [], nav = await lanzar(wav("primera.wav", primera.midi, 3.2, 1, 40)), { ctx, pag } = await abrir(nav, errores);
  await abrirOpciones(pag);
  ok(!(await pag.$('[data-calibrar="cancion"]')) && !(await pag.$('[data-calibrar="todo"]')) && !(await pag.$("[data-probar-abrir]")) && !(await pag.$("[data-registrar-abrir]")), "calib-6: ya no están las otras modales (calibrar la canción, toda la mano, probar, registrar)");
  await pag.click("[data-calibrar-abrir]");
  ok(await espera(pag, "[data-calibrar-tab]"), "el acceso de la ruedita abre la pantalla «Calibrar mi bandoneón»");
  await pag.click(`[data-mano-cal="${primera.id[0]}"]`);
  const oye = () => pag.evaluate(() => [...document.querySelectorAll('[data-btn][data-estado="oye"]')].map((e) => e.getAttribute("data-btn")));
  let ids = []; for (let k = 0; k < 50 && !ids.includes(primera.id); k++) { await pag.waitForTimeout(200); ids = await oye(); }
  ok(ids.includes(primera.id), `la ventana en vivo: lo que suena ilumina su tecla en celeste (${ids.join()} · esperaba ${primera.id})`);
  ok(new RegExp("tecla " + primera.id).test(await pag.evaluate(() => (document.querySelector("[data-ventana-texto]") || {}).innerText || "")), "y la ventana dice nota y tecla");
  await pag.click(`[data-btn="${primera.id}"]`);
  ok(await espera(pag, "[data-calibracion]"), "tocar una tecla en la pantalla empieza a calibrarla (abriendo y después cerrando)");
  ok(await pag.evaluate((id) => document.querySelector(`[data-btn="${id}"]`).getAttribute("data-estado") !== "", primera.id), "la tecla que se calibra queda marcada");
  let vuelta = false; const vistos = new Set();
  for (let k = 0; k < 160 && !vuelta; k++) {
    await pag.waitForTimeout(250);
    const e = await pag.evaluate(() => { const c = document.querySelector("[data-calibracion]"); return c ? c.getAttribute("data-calibracion") : (document.querySelector("[data-cal-reposo]") ? "VUELTA" : null); });
    if (e === "VUELTA") vuelta = true;
    else if (e === "otra") { if (!vistos.has("otra")) { const t = await pag.evaluate(() => document.querySelector('[data-calibracion="otra"]').innerText); ok(/Escuché/.test(t) && /tendría que sonar/.test(t), "si suena OTRA nota, dice qué escuchó y qué esperaba"); } vistos.add("otra"); await pag.click('[data-otra="registrar"]'); }
    else if (e === "bien") {
      if (!vistos.has("bien")) { await pag.waitForTimeout(2200); ok(await pag.evaluate(() => document.querySelector("[data-calibracion]").getAttribute("data-calibracion") === "bien" && !!document.querySelector("[data-seguir]")), "se queda en el ✓ hasta que la persona confirme «Siguiente»"); }
      vistos.add("bien"); await pag.click("[data-seguir]");
    } else if (e) vistos.add(e);
  }
  ok(vuelta, "al terminar abriendo y cerrando vuelve a pedir otra tecla (sin pantalla final: es una tecla por vez)");
  ok(/1 de \d+ teclas/i.test(await pag.evaluate(() => document.querySelector("[data-cal-reposo]").innerText)), "y cuenta la tecla lista");
  ok(await pag.evaluate((id) => document.querySelector(`[data-btn="${id}"]`).getAttribute("data-estado") === "hecha", primera.id), "la tecla calibrada se ve en verde");
  await pag.evaluate(() => { window.__CALLS = []; window.__CAL = { guardar: (a, o) => { window.__CALLS.push({ o, n: Object.keys(a.reg).length }); return Promise.resolve(); } }; });
  await pag.click("[data-cal-guardar]"); await pag.waitForTimeout(200);
  const llamadas = await pag.evaluate(() => window.__CALLS);
  ok(llamadas.length === 1 && llamadas[0].o === "registrar" && llamadas[0].n >= 2, "al guardar, lo detectado se manda también a la cuenta");
  const reg = await pag.evaluate(() => JSON.parse(localStorage.getItem("bandomaps_afinacion") || "{}"));
  ok(reg.reg && reg.reg[`${primera.id}|abre`] && reg.reg[`${primera.id}|cierra`], "«Guardar» deja la tecla calibrada abriendo y cerrando en el aparato");
  ok(!!(await pag.$('[data-afin-modo="ajustar"]')) && !!(await pag.$("[data-afin-borrar]")), "con algo guardado, se puede elegir cómo seguir (ajustar o ignorar) y borrar la calibración");
  await pag.click("[data-calibrar-salir]");
  ok(await espera(pag, "[data-cancion]"), "«Salir» vuelve a Canciones (de donde se abrió)");
  ok(!errores.length, "sin errores (calibrar): " + errores.join(" | "));
  await ctx.close(); await nav.close();
})());
partes.push((async () => {
  const errores = [], nav = await lanzar(wav("primera2.wav", primera.midi, 3.2, 1, 12)), { ctx, pag } = await abrir(nav, errores);
  await abrirOpciones(pag); await pag.click("[data-escucha-toggle]");
  ok(await espera(pag, "[data-recomendar]") && (await pag.getAttribute("[data-escucha-toggle]", "aria-pressed")) === "false", "calib-6: al querer usar el micrófono sin calibrar, recomienda calibrar primero");
  await pag.click('[data-reco="igual"]');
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
  await pag.click("[data-plegar]");   // con el panel abierto está en Ajustes; plegado, flota en el costado
  // afinacion-2: el La de referencia, un texto flotante en el costado y un cuadro para elegirlo
  const textoLa = () => pag.evaluate(() => (document.querySelector("[data-referencia-texto]") || {}).innerText || "");
  ok(/La 440 Hz/.test(await textoLa()), "afinacion-2: la pantalla dice «La 440 Hz» en un texto flotante");
  ok(await pag.evaluate(() => { const e = document.querySelector("[data-referencia]"); const c = getComputedStyle(document.querySelector("[data-referencia-texto]")); return !!e && c.backgroundColor === "rgba(0, 0, 0, 0)" && getComputedStyle(e).position === "absolute"; }), "sin fondo y sin ocupar lugar (flota en el costado)");
  await pag.click("[data-referencia-texto]"); await pag.waitForTimeout(150);
  ok(!!(await pag.$("[data-referencia-cuadro]")) && (await pag.$$("[data-referencia-hz]")).length === 5, "al tocarlo se abre el cuadro con las afinaciones comunes");
  await pag.click('[data-referencia-hz="446"]'); await pag.waitForTimeout(150);
  ok(/La 446 Hz/.test(await textoLa()), "elegir 446 cambia el texto al instante");
  const guardada = await pag.evaluate(() => JSON.parse(localStorage.getItem("bandomaps_escucha") || "{}"));
  ok(guardada.ref === 446 && Number.isFinite(guardada.umbral), "queda en el aparato sin pisar el umbral");
  await pag.fill("[data-referencia-campo]", "443,5"); await pag.keyboard.press("Enter"); await pag.waitForTimeout(150);
  ok(/La 443,5 Hz/.test(await textoLa()), "también se puede escribir otra (443,5)");
  await pag.click("[data-referencia-440]"); await pag.waitForTimeout(150);
  ok(/La 440 Hz/.test(await textoLa()) && !(await pag.$("[data-referencia-440]")), "«Volver a 440»");
  await pag.click("[data-referencia-cerrar]"); await pag.waitForTimeout(100);
  ok(!(await pag.$("[data-referencia-cuadro]")), "«Listo» cierra el cuadro");
  await abrirOpciones(pag); ok((await pag.$$("[data-referencia]")).length === 1 && !!(await pag.$("[data-hoja] [data-referencia]")), "y en Ajustes también se elige");
  if (process.env.FOTOS) await pag.screenshot({ path: path.join(process.env.FOTOS, "ajustes.png") });
  ok(!errores.length, "sin errores (escucha): " + errores.join(" | "));
  await ctx.close(); await nav.close();
})());
await Promise.all(partes);
server.close();
console.log(`${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
