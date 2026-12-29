// pruebas/dosmanos-pantalla.mjs — con navegador (27-dic-2026): dar vuelta el fuelle con un dedo mientras OTRO sostiene una tecla (fuelle-4) y practicar una mano mientras suena la otra (dosmanos-1).
//   node pruebas/dosmanos-pantalla.mjs        (con DIST=<carpeta> usa una compilación ya hecha; con FOTOS=<carpeta> deja capturas)
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let pasadas = 0, fallidas = 0;
const ok = (c, t) => { if (c) { pasadas++; console.log("✓ " + t); } else { fallidas++; console.log("✖ " + t); } };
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



// Cada sonido que arranca queda anotado: las muestras (con su grabación) y los golpes del metrónomo (osciladores cuadrados)
const ESPIA = `(() => { window.__S = []; const P = AudioScheduledSourceNode.prototype, st = P.start, sp = P.stop;
  AudioBufferSourceNode.prototype.start = function (...a) { this.__n = window.__S.push({ k: "nota", en: performance.now(), fin: 0 }) - 1; return st.apply(this, a.slice(0, 1)); };
  AudioBufferSourceNode.prototype.stop = function (...a) { if (this.__n !== undefined) window.__S[this.__n].fin = performance.now(); return sp.apply(this, a); };
  OscillatorNode.prototype.start = function (...a) { window.__S.push({ k: this.type === "square" ? "golpe" : "nota", en: performance.now(), t: a[0], f: this.frequency.value }); return st.apply(this, a); }; })();`;

let dist = process.env.DIST; const propia = !dist;
if (propia) { dist = fs.mkdtempSync(path.join(os.tmpdir(), "dosmanos-dist-")); console.log("• compilando…"); execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", dist, "--logLevel", "error"], { cwd: raiz, stdio: "inherit" }); }
const serv = await servir(dist), origen = "http://127.0.0.1:" + serv.address().port, chromium = await cargarPlaywright();
const nav = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const abrir = async (vp, prefs = {}) => {
  const c = await nav.newContext({ viewport: vp, hasTouch: true, deviceScaleFactor: process.env.FOTOS ? 2 : 1 }), errores = [];
  await c.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin !== origen) return r.abort(); if (u.pathname === "/cuenta/firebase.js") return r.fulfill({ contentType: "text/javascript", body: FIREBASE_FALSO }); return r.continue(); });
  await c.addInitScript(ESPIA); await c.addInitScript((p) => { if (!localStorage.getItem("bandomaps_cancion")) localStorage.setItem("bandomaps_cancion", JSON.stringify(p)); }, prefs);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", (e) => errores.push(e.message)); await p.goto(origen + "/"); await p.waitForTimeout(1500);
  const cdp = await c.newCDPSession(p), dedos = new Map();
  const manda = (type) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [...dedos].map(([id, q]) => ({ id, ...q })) });
  const centro = async (sel) => { const b = await p.locator(sel).first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  return { p, errores, centro, baja: async (id, q) => { dedos.set(id, q); await manda("touchStart"); await p.waitForTimeout(60); }, sube: async (id) => { const q = dedos.get(id); dedos.delete(id); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [{ id, ...q }] }); await p.waitForTimeout(60); },   // al levantar se nombra el dedo que se levanta
    ir: async (re) => { const e = p.locator("[role=dialog] button", { hasText: "Entendido" }); if (await e.count()) await e.first().click(); await p.locator('[data-sala-nav="practicar"]').first().click(); await p.waitForTimeout(300);
      await p.evaluate((x) => { const b = [...document.querySelectorAll(".nav-item")].find((y) => new RegExp(x).test((y.innerText || "").trim())); if (b) b.click(); }, re); await p.waitForTimeout(700); },
    foto: async (n) => { if (process.env.FOTOS) await p.screenshot({ path: path.join(process.env.FOTOS, n + ".png") }); }, cierra: () => c.close() };
};
const caso = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ": " + e.message.split("\n")[0]); } };

// Un dedo sostiene una tecla y otro toca el letrero: cambia al apoyar, la tecla sigue apretada y vuelve a sonar con su otra nota
const conDosDedos = async (v, nombre, tecla, encendida) => {
  await v.baja(1, await v.centro(tecla)); const antes = await v.p.evaluate(() => window.__S.length);
  ok(antes > 0, nombre + ": la tecla suena");
  const dir = () => v.p.locator("[data-letrero-fuelle]").first().getAttribute("data-letrero-fuelle"), d0 = await dir(), lugar = await v.centro("[data-letrero-fuelle]");
  await v.baja(2, lugar); ok((await dir()) !== d0, nombre + ": el fuelle cambia al apoyar el otro dedo, sin levantarlo");
  const s = await v.p.evaluate(() => window.__S); ok(s.length === antes + 1 && s[antes - 1].fin > 0, nombre + ": la tecla apretada vuelve a sonar con la otra nota y la anterior se apaga");
  ok(await encendida(), nombre + ": la tecla sigue apretada"); await v.sube(2); ok((await dir()) !== d0, nombre + ": al levantar el dedo no vuelve atrás");
  await v.baja(2, lugar); await v.sube(2); ok((await dir()) === d0, nombre + ": otro toque lo vuelve, en el mismo lugar"); await v.sube(1);
  await v.p.waitForTimeout(150); const f = await v.p.evaluate(() => window.__S.filter((x) => x.k === "nota" && !x.fin).length); ok(f === 0, nombre + ": al soltar la tecla no queda nada sonando");
  ok(!v.errores.length, nombre + ": sin errores " + v.errores.join());
};
const DOS = { cancion: "estudio-dos-manos", modo: "ritmo", vel: 1, autoVel: false };
const op = (v) => v.p.locator('[data-practica]').first();
await Promise.all([
  caso("bandoneón", async () => { const v = await abrir({ width: 1024, height: 768 }); await v.ir("^\\W*Bandoneón"); await v.p.locator("[data-letrero-fuelle]").waitFor(); await v.p.waitForTimeout(1500);
    const caja = await v.p.evaluate(() => { const t = [...document.querySelectorAll("div")].filter((d) => /MANO DERECHA/.test(d.textContent) && d.children.length === 2).pop(), r = t.children[1].getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    await v.p.evaluate((c) => { const m = document.createElement("i"); m.id = "marca"; m.style.cssText = `position:absolute;left:${c.x + c.w / 2 + scrollX}px;top:${c.y + c.h / 2 + scrollY}px;width:2px;height:2px;pointer-events:none`; document.body.append(m); }, caja);
    await conDosDedos(v, "Bandoneón", "#marca", async () => /SOL|LA|SI|DO|RE|MI|FA/.test(await v.p.locator("body").innerText())); await v.foto("bandoneon"); await v.cierra(); }),
  caso("ejecución", async () => { const v = await abrir({ width: 1024, height: 768 }); await v.ir("Ejecución"); await v.p.locator("[data-letrero-fuelle]").waitFor(); await v.p.waitForTimeout(1500);
    await v.foto("ejecucion"); await conDosDedos(v, "Ejecución", '[data-btn="R10"]', async () => true); await v.cierra(); }),
  caso("dos manos, apaisado", async () => { const v = await abrir({ width: 1180, height: 820 }, DOS); await v.ir("Canciones"); await op(v).waitFor();
    ok(await v.p.locator('[data-teclado-mano]').count() === 2, "se ven los dos teclados"); await v.foto("dos-inicio");
    ok(await v.p.locator('[data-metronomo][aria-pressed="true"]').count() > 0, "a dos manos el metrónomo viene prendido");
    const w = await v.p.evaluate(() => ["izq", "der"].map((m) => document.querySelector(`[data-teclado-mano=${m}] [data-btn]`).getBoundingClientRect().width)); ok(w[1] > w[0], "la mano que se practica se ve más grande");
    await v.p.evaluate(() => { window.__S.length = 0; }); await v.p.locator("[data-play-grande]").click(); await v.p.waitForTimeout(3600); await v.foto("dos-sonando");
    let s = await v.p.evaluate(() => ({ g: window.__S.filter((x) => x.k === "golpe"), n: window.__S.filter((x) => x.k === "nota").length }));
    ok(s.g.length >= 4 && s.g.length <= 7, "el metrónomo golpea un tiempo tras otro (" + s.g.length + ")"); const dif = s.g.slice(1).map((x, i) => x.t - s.g[i].t).slice(1);   // el primero se descarta: el reloj del audio recién despierta
    ok(dif.every((d) => Math.abs(d - 60 / 84) < 0.03), "parejo: " + dif.map((d) => d.toFixed(3)));
    ok(s.n >= 3, "la izquierda suena sola (" + s.n + " notas)");
    const lit = await v.p.evaluate(() => [...document.querySelectorAll('[data-estado="pide"]')].map((e) => e.getAttribute("data-btn")[0])); ok(lit.every((x) => x === "R"), "sólo se piden botones de la mano que se practica");
    // El fuelle, en plena canción: no se corta ni vuelve a empezar
    const f0 = await v.p.locator("[data-cartel-fuelle]").getAttribute("data-cartel-fuelle"), c0 = await v.centro("[data-cartel-fuelle]"); await v.baja(5, c0); await v.sube(5); const f1 = await v.p.locator("[data-cartel-fuelle]").getAttribute("data-cartel-fuelle"), no = await v.p.locator("[data-no-vuelta]").count();
    ok(f1 !== f0 || no === 1, "tocar el cartel da vuelta el fuelle, o dice por qué no"); ok(await v.p.locator('[data-cancion="va"]').count() === 1 && !(await v.p.locator("[data-cuenta]").count()), "y la canción sigue sin volver a empezar");
    await v.p.locator('[data-play="va"]').click(); await v.p.locator("[data-metronomo]").first().click(); await v.p.locator("[data-otra-suena]").first().click(); await v.p.evaluate(() => { window.__S.length = 0; });
    await v.p.locator("[data-play-grande]").click(); await v.p.waitForTimeout(1500); ok((await v.p.evaluate(() => window.__S.length)) === 0, "apagados el metrónomo y la otra mano, no suena nada solo");
    await v.p.locator('[data-play="va"]').click(); await v.p.locator('[data-practica="L"]').first().click(); await v.p.waitForTimeout(400); const w2 = await v.p.evaluate(() => ["izq", "der"].map((m) => document.querySelector(`[data-teclado-mano=${m}] [data-btn]`).getBoundingClientRect().width)); ok(w2[0] > w[0] && w2[1] < w[1], "con la izquierda se agranda la izquierda y se achica la derecha: " + [...w, ...w2].map(Math.round));
    await v.p.locator('[data-practica="dos"]').first().click(); await v.p.waitForTimeout(300); await v.foto("dos-juntas"); ok(!(await v.p.locator("[data-otra-suena]").count()), "con las dos juntas no hay otra mano que suene");
    ok(!v.errores.length, "sin errores " + v.errores.join()); await v.cierra(); }),
  caso("espera", async () => { const v = await abrir({ width: 1180, height: 820 }, { ...DOS, modo: "espera", practica: "L", otraSuena: false }); await v.ir("Canciones"); await op(v).waitFor(); await v.p.locator("[data-play-grande]").click(); await v.p.waitForTimeout(1900);
    const pide = () => v.p.evaluate(() => [...document.querySelectorAll('[data-estado="pide"]')].map((e) => e.getAttribute("data-btn"))); let q = await pide(); ok(q.length === 1 && q[0][0] === "L", "Espera, izquierda: pide el bajo (" + q + ")");
    await v.baja(1, await v.centro(`[data-btn="${q[0]}"]`)); await v.sube(1); await v.p.waitForTimeout(1000); q = await pide(); ok(q.length === 2, "después pide el acorde de dos notas (" + q + ")");
    await v.baja(1, await v.centro(`[data-btn="${q[0]}"]`)); await v.baja(2, await v.centro(`[data-btn="${q[1]}"]`)); await v.sube(1); await v.sube(2); await v.p.waitForTimeout(200); ok(/2 de 46/.test(await v.p.locator("[data-cuenta-notas]").innerText()), "las dos juntas cuentan como un paso: " + (await v.p.locator("[data-cuenta-notas]").innerText()));
    const g = await v.p.evaluate(() => window.__S.filter((x) => x.k === "golpe").length); ok(g === 0, "en Espera no golpea el metrónomo"); await v.cierra(); }),
  ...[["telefono-parado", 390, 800], ["telefono-acostado", 844, 390]].map(([n, w, h]) => caso(n, async () => { const v = await abrir({ width: w, height: h }, DOS); await v.ir("Canciones"); await op(v).waitFor(); await v.foto(n + "-inicio");
    ok(await v.p.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), p = q("[data-panel]"); return ["[data-cartel-fuelle]", "[data-fuelle-auto]"].every((s) => { const r = q(s); return r.right <= p.left || r.bottom <= p.top; }); }), n + ": quieta, el panel no tapa ni el cartel del fuelle ni el automático"); await v.p.locator("[data-play-grande]").click(); await v.p.waitForTimeout(2600); await v.foto(n);
    const t = await v.p.evaluate(() => { const c = document.querySelector("[data-cartel-fuelle]").getBoundingClientRect(); return [...document.querySelectorAll("[data-btn]")].filter((e) => { const r = e.getBoundingClientRect(); return r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }).length; }); ok(t === 0, n + ": el cartel no tapa ningún botón (" + t + ")");
    const f = await v.p.evaluate(() => [...document.querySelectorAll("[data-btn]")].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight; }).length); ok(f === 0, n + ": todos los botones entran en la pantalla (" + f + ")"); await v.cierra(); })),
  caso("una mano", async () => { const v = await abrir({ width: 390, height: 800 }, { cancion: "cumparsita-a", modo: "ritmo", vel: 0.6 }); await v.ir("Canciones"); await v.p.locator("[data-play-grande]").waitFor(); ok(!(await v.p.locator("[data-practica]").count()), "una canción de una mano no pregunta qué mano");
    await v.p.evaluate(() => { window.__S.length = 0; }); await v.p.locator("[data-play-grande]").click(); await v.p.waitForTimeout(1500); await v.foto("una-mano"); ok((await v.p.evaluate(() => window.__S.length)) === 0, "y sigue sin metrónomo si nadie lo prende");
    const t = await v.p.evaluate(() => { const c = document.querySelector("[data-cartel-fuelle]").getBoundingClientRect(); return [...document.querySelectorAll("[data-btn]")].filter((e) => { const r = e.getBoundingClientRect(); return r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }).length; }); ok(t === 0, "una mano, teléfono parado: el cartel no tapa ningún botón (" + t + ")"); await v.cierra(); }),
]);
await nav.close(); serv.close(); if (propia) fs.rmSync(dist, { recursive: true, force: true });
console.log(`\n${pasadas} pasadas, ${fallidas} fallidas`); process.exit(fallidas ? 1 : 0);
