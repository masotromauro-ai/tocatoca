// pruebas/inclinado-pantalla.mjs — con navegador (29-dic-2026): «Dos manos en tablet», la propuesta de los teclados inclinados: se toca con dos dedos a la vez, el dedo vale aunque no le acierte al dibujo,
// las barras llegan por el costado de cada mano, los mandos no tapan teclas y sólo la ve el administrador.
//   node pruebas/inclinado-pantalla.mjs        (con DIST=<carpeta> usa una compilación ya hecha; con FOTOS=<carpeta> deja capturas)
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
const ficha = { activo: true, rol: "@ROL@", nombre: "Humo", mail: "humo@ejemplo.invalid" };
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
  OscillatorNode.prototype.start = function (...a) { this.__n = window.__S.push({ k: this.type === "square" ? "golpe" : "nota", en: performance.now(), t: a[0], f: this.frequency.value }) - 1; return st.apply(this, a); };
  OscillatorNode.prototype.stop = function (...a) { if (this.__n !== undefined) window.__S[this.__n].fin = performance.now(); return sp.apply(this, a); }; })();`;   // si la grabación todavía no bajó, la tecla suena con osciladores: también tienen que apagarse

let dist = process.env.DIST; const propia = !dist;
if (propia) { dist = fs.mkdtempSync(path.join(os.tmpdir(), "inclinado-dist-")); console.log("• compilando…"); execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", dist, "--logLevel", "error"], { cwd: raiz, stdio: "inherit" }); }
const serv = await servir(dist), origen = "http://127.0.0.1:" + serv.address().port, chromium = await cargarPlaywright();
const nav = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const abrir = async (vp, prefs = {}, rol = "admin") => {
  const c = await nav.newContext({ viewport: vp, hasTouch: true, deviceScaleFactor: process.env.FOTOS ? 2 : 1 }), errores = [];
  await c.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin !== origen) return r.abort(); if (u.pathname === "/cuenta/firebase.js") return r.fulfill({ contentType: "text/javascript", body: FIREBASE_FALSO.replace("@ROL@", rol) }); return r.continue(); });
  await c.addInitScript(ESPIA); await c.addInitScript((p) => { if (!localStorage.getItem("bandomaps_inclinado_cancion")) localStorage.setItem("bandomaps_inclinado_cancion", JSON.stringify(p)); }, prefs);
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
const entrar = async (v) => { await v.ir("Dos manos en tablet"); await v.p.locator("[data-inclinado]").waitFor(); await v.p.waitForTimeout(250); };
const teclas = (v) => v.p.evaluate(() => [...document.querySelectorAll("[data-inclinado] [data-btn]")].map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.btn, x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 }; }));
const sep = async (v) => +(await v.p.locator("[data-inclinado]").getAttribute("data-sep"));
const elegir = async (v, forma) => { await v.p.locator("[data-abre-opciones]").click(); await v.p.locator(`[data-forma="${forma}"]`).click(); await v.p.keyboard.press("Escape"); if (await v.p.locator('[data-hoja="inclinado"]').count()) await v.p.locator('[data-hoja="inclinado"] button').first().click(); await v.p.waitForTimeout(150); };
const TABLETS = [["iPad", 1080, 810], ["iPad mini", 1133, 744], ["Android 10", 1280, 800], ["iPad Pro", 1366, 1024]];

await Promise.all([
  ...TABLETS.map(([n, w, h]) => caso(n, async () => {
    const v = await abrir({ width: w, height: h }); await entrar(v);
    for (const alta of ["v", "der", "igual", "izq"]) {
      if (alta === "der") await elegir(v, "junta"); if (alta !== "v") await v.p.locator(`[data-alta="${alta}"]`).click();
      await v.p.waitForTimeout(120); const t = await teclas(v), s = await sep(v);
      const m = await v.p.evaluate(() => [...document.querySelectorAll("[data-mandos] button, [data-titulo-inclinado]")].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
      const tapa = t.filter((q) => m.some(([a, b, c, d]) => Math.hypot(q.x - Math.max(a, Math.min(c, q.x)), q.y - Math.max(b, Math.min(d, q.y))) < q.r)).map((q) => q.id);
      ok(t.length === 71 && t.every((q) => q.x - q.r >= 0 && q.y - q.r >= 0 && q.x + q.r <= w && q.y + q.r <= h), `${n}, ${alta}: las 71 teclas entran enteras (${s} px entre teclas)`);
      ok(m.every(([a, , c]) => a >= 0 && c <= w), `${n}, ${alta}: los mandos entran enteros`);
      ok(!tapa.length, `${n}, ${alta}: los mandos no tapan ninguna tecla ${tapa.join()}`);
      await v.foto(`${n}-${alta}`.replace(/ /g, "-"));
    }
    ok(!v.errores.length, n + ": sin errores " + v.errores.join()); await v.cierra();
  })),
  caso("dedos", async () => {
    const v = await abrir({ width: 1080, height: 810 }); await entrar(v); const t = Object.fromEntries((await teclas(v)).map((q) => [q.id, q])), s = await sep(v);
    const son = () => v.p.evaluate(() => window.__S.filter((x) => x.k === "nota" && !x.fin).length), apretadas = () => v.p.evaluate(() => [...document.querySelectorAll("[data-apretada]")].map((e) => e.dataset.btn).sort().join());
    await v.baja(1, { x: t.L17.x, y: t.L17.y }); await v.baja(2, { x: t.R19.x, y: t.R19.y }); ok((await apretadas()) === "L17,R19" && (await son()) >= 2, "un dedo de cada mano: suenan las dos teclas a la vez");
    await v.sube(1); ok((await apretadas()) === "R19", "al levantar uno, el otro sigue"); await v.sube(2); await v.p.waitForTimeout(150); ok((await son()) === 0, "al levantar los dos no queda nada sonando");
    const borde = t.R19.r + 2; await v.baja(1, { x: t.R19.x + borde * 0.7, y: t.R19.y - borde * 0.2 }); ok((await apretadas()) === "R19", "el dedo corrido hacia el borde de la tecla vale igual"); await v.sube(1);
    let peor = 0; for (const q of Object.values(t)) { const a = (q.x * 7 + q.y) % 6.283; const x = q.x + Math.cos(a) * s * 0.45, y = q.y + Math.sin(a) * s * 0.45, cerca = Object.values(t).sort((p, r) => Math.hypot(p.x - x, p.y - y) - Math.hypot(r.x - x, r.y - y))[0]; if (cerca.id !== q.id) peor++; }
    ok(peor === 0, "corrido un 45 % de la separación, en cualquier dirección, sigue siendo la misma tecla en las 71");
    await v.baja(1, { x: 1060, y: 790 }); ok((await apretadas()) === "", "la palma apoyada en el rincón no toca nada"); await v.sube(1);
    const antes = await v.p.evaluate(() => document.querySelector('[data-btn="L17"]').innerText); await v.baja(1, await v.centro("[data-cartel-fuelle]")); await v.sube(1); ok((await v.p.evaluate(() => document.querySelector('[data-btn="L17"]').innerText)) !== antes, "tocar el cartel da vuelta el fuelle y las teclas cambian de nota");
    await elegir(v, "junta"); await v.p.locator('[data-inclina="+"]').click(); ok((await v.p.locator("[data-grados]").getAttribute("data-grados")) === "30", "la inclinación sube de a 5°"); await v.p.reload(); await v.p.waitForTimeout(1500); await entrar(v); ok((await v.p.locator("[data-grados]").getAttribute("data-grados")) === "30", "y queda guardada en el aparato");
    ok(!v.errores.length, "dedos: sin errores " + v.errores.join()); await v.cierra();
  }),
  caso("canción", async () => {
    const v = await abrir({ width: 1180, height: 820 }, { modo: "espera", practica: "dos", vel: 0.6, nombres: true }); await entrar(v); await v.p.locator("[data-play]").click(); await v.p.waitForTimeout(700); await v.foto("espera-viene");
    await v.p.waitForFunction(() => document.querySelectorAll('[data-estado="pide"]').length > 0, null, { timeout: 9000 }); await v.p.waitForTimeout(600); await v.foto("espera-pide");
    let pasos = 0; for (let i = 0; i < 6; i++) {
      await v.p.waitForFunction(() => document.querySelectorAll('[data-estado="pide"]').length > 0, null, { timeout: 9000 });
      const p = await v.p.evaluate(() => [...document.querySelectorAll('[data-estado="pide"]')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
      for (const [k, q] of p.entries()) await v.baja(k + 1, q); await v.foto("espera-toca-" + i); for (const k of p.keys()) await v.sube(k + 1); pasos++; await v.p.waitForTimeout(150);
    }
    ok(pasos === 6, "Espera: con los dedos en las teclas iluminadas de las dos manos la canción avanza");
    await v.p.locator("[data-play]").click(); await v.p.waitForTimeout(200); const txt = await v.p.locator("[data-titulo-inclinado]").innerText(), n = +(/· (\d+) de/.exec(txt) || [])[1]; ok(n >= 6, "y cuenta lo tocado: " + txt); await v.cierra();
  }),
  caso("lluvia", async () => {
    const v = await abrir({ width: 1180, height: 820 }, { modo: "ver", practica: "dos", vel: 0.8 }); await entrar(v); await v.p.locator("[data-play]").click();
    // Se mira qué trozos de barra hay junto a los costados: los de la izquierda tienen que venir del borde izquierdo o de arriba en la mitad izquierda, y los de la derecha, de su lado
    const visto = { izq: 0, der: 0 }; for (let i = 0; i < 14; i++) { await v.p.waitForTimeout(220); if (i === 9) await v.foto("ver"); const r = await v.p.evaluate(() => { const c = document.querySelector("[data-lluvia]"), x = c.getContext("2d"), n = (a, b) => { const m = c.width / 2, d = x.getImageData(a, 0, b - a, c.height).data, e = x.getImageData(a ? m : 0, 0, m, 40).data; let s = 0; for (const q of [d, e]) for (let j = 3; j < q.length; j += 4) if (q[j] > 90) s++; return s; }; return [n(0, 40), n(c.width - 40, c.width)]; }); visto.izq += r[0]; visto.der += r[1]; }
    ok(visto.izq > 0 && visto.der > 0, `las barras de cada mano entran por su lado de la pantalla (${visto.izq} y ${visto.der} puntos)`); ok(!v.errores.length, "lluvia: sin errores " + v.errores.join()); await v.cierra();
  }),
  caso("opciones", async () => {
    const v = await abrir({ width: 1080, height: 810 }); await entrar(v); await v.p.locator("[data-abre-opciones]").click(); await v.p.locator('[data-hoja="inclinado"]').waitFor(); await v.foto("opciones");
    await v.p.locator('[data-modo-cancion="ritmo"]').click(); await v.p.locator('[data-practica="R"]').click(); await v.p.locator("[data-hoja-play]").click(); await v.p.waitForTimeout(400); ok((await v.p.locator("[data-inclinado]").getAttribute("data-inclinado")) === "va", "desde la hoja se elige modo y mano, y empieza");
    ok((await v.p.evaluate(() => localStorage.getItem("bandomaps_cancion"))) === null || !(await v.p.evaluate(() => localStorage.getItem("bandomaps_cancion"))).includes('"ritmo"'), "no cambia los ajustes de Canciones"); await v.cierra();
  }),
  ...["docente", "alumno"].map((rol) => caso(rol, async () => { const v = await abrir({ width: 1080, height: 810 }, {}, rol); const n = await v.p.evaluate(() => { document.querySelectorAll('[data-sala-nav="practicar"]').forEach((b) => b.click()); return new Promise((r) => setTimeout(() => r((document.body.innerText.match(/Dos manos en tablet/g) || []).length), 500)); }); ok(n === 0, `${rol}: no la ve en ningún lado`); await v.cierra(); })),
]);
await caso("enlace directo", async () => {   // «/?ir=dosmanos»: para mandarlo por mensaje
  for (const rol of ["admin", "docente", "alumno"]) { const v = await abrir({ width: 1080, height: 810 }, {}, rol); await v.p.goto(origen + "/?ir=dosmanos"); await (rol === "admin" ? v.p.locator("[data-inclinado]").waitFor({ timeout: 30000 }).catch(() => {}) : v.p.waitForTimeout(2500)); await v.foto("enlace-" + rol); const n = await v.p.locator("[data-inclinado]").count(); ok(n === (rol === "admin" ? 1 : 0) && !v.errores.length, "el enlace directo, como " + rol + ": " + (n ? "los dos teclados" : "su inicio de siempre")); await v.cierra(); }
});
await nav.close(); serv.close(); if (propia) fs.rmSync(dist, { recursive: true, force: true });
console.log(`\n${pasadas} bien, ${fallidas} mal`); process.exit(fallidas ? 1 : 0);
