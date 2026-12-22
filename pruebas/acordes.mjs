// node pruebas/acordes.mjs — «Tus posiciones de acordes» (public/acordes.html): la cuenta, y la página en un navegador de teléfono con la base de mentira. CAPTURAS=<carpeta> deja las fotos.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { armar } from "../herramientas/acordes-datos.mjs";
import { ACORDES, RAICES, TECLAS } from "../public/acordes/datos.js";
import * as P from "../public/acordes/acordes.js";
import { problemaDeSoporte } from "../public/cuenta/soporte.js";
let bien = 0, mal = 0;
const caso = async (n, f) => { try { await f(); bien++; console.log("✓ " + n); } catch (e) { mal++; console.log("✗ " + n + "\n   " + e.message); } };
const es = (a, b, q = "") => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${q} salió ${x.slice(0, 300)}, se esperaba ${y.slice(0, 300)}`); };
const raiz = new URL("../public/", import.meta.url).pathname;

await caso("los datos generados son los de la app de hoy", () => { if (armar() !== fs.readFileSync(raiz + "acordes/datos.js", "utf8")) throw new Error("correr: node herramientas/acordes-datos.mjs"); });
await caso("12 tonalidades × 2 manos × 2 tipos × 2 fuelles × 7 grados, y ningún botón inexistente", () => { es([RAICES.length, Object.keys(ACORDES).length], [12, 672]);
  for (const k in ACORDES) { const ids = P.propuesta(k); if (ids.length < 3 || ids.some((i) => !P.tecla(P.partes(k).mano, i))) throw new Error(k); } });
await caso("lo que propone la app no avisa notas ajenas; una de más sí", () => { for (const k in ACORDES) es(P.ajenas(k, P.propuesta(k)), [], k);
  const re = TECLAS.L.find((t) => t.abre % 12 === 2); es(P.ajenas("C-L-3-abre-0", [...P.propuesta("C-L-3-abre-0"), re.id]).length, 1); });
await caso("«siguiente» recorre los 56 de una tonalidad una sola vez", () => { const v = new Set(); let k = "C-L-3-abre-0"; while (k) { if (v.has(k)) throw new Error("repite " + k); v.add(k); k = P.siguiente(k); } es(v.size, 56); });
await caso("los 672 con aclaración entran en avisos válidos y se vuelven a leer iguales", () => {
  const r = Object.fromEntries(Object.keys(ACORDES).map((k, i) => [k, { ids: P.enOrden(k, P.propuesta(k)).slice(i % 2), nota: i % 3 ? "" : "con el 3, [así]" }])), t = P.textos(r, "el bajo cerca");
  for (const x of t) es(problemaDeSoporte("pedido", x), "", "aviso"); if (t.some((x) => x.length > 2000)) throw new Error("largo"); const v = P.leer(t); es(Object.keys(v).length, 672); for (const k in r) es(v[k], r[k], k); });

const tipos = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".wav": "audio/wav" };
const s = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": tipos[path.extname(f)] || "text/plain" }); r.end(e ? "" : b); }); });
await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
const { chromium } = createRequire(import.meta.url)("playwright"), nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), errores = [];
const FB = `export let auth={currentUser:null,authStateReady:async()=>{}};export const db={};export const SDK="",VERSION="m";export const cargarFirebase=async()=>true;
export const A={signInWithEmailAndPassword:async(a,m,c)=>{if(c!=="buena")throw{code:"auth/invalid-credential"};auth.currentUser={uid:"p"};}};window.__env=[];window.__rol="docente";
export const F={doc:(...a)=>({id:"x",r:a}),collection:()=>({}),getDoc:async()=>({exists:()=>true,data:()=>({activo:true,rol:window.__rol,nombre:"Profe"})}),
writeBatch:()=>{const l=[];return{set:(r,d)=>l.push(d),commit:async()=>{if(window.__falla)throw{code:"unavailable"};window.__env.push(...l);}}}};`;
await ctx.route("**/*", (r) => { const u = r.request().url(); return u.endsWith("/cuenta/firebase.js") ? r.fulfill({ contentType: "text/javascript", body: FB }) : u.includes("127.0.0.1") ? r.continue() : r.abort(); });
const p = await ctx.newPage(); p.on("pageerror", (e) => errores.push(e.message));
const foto = (n, full) => process.env.CAPTURAS && p.screenshot({ path: `${process.env.CAPTURAS}/${n}.png`, fullPage: !!full });
await p.goto(`http://127.0.0.1:${s.address().port}/acordes.html`);
const prendidos = () => p.evaluate(() => [...document.querySelectorAll(".t.on")].map((x) => x.dataset.id).sort().join());
const tocar = async (id) => { const b = await p.locator(`[data-id="${id}"]`).boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
const k0 = "C-L-3-abre-0", ini = P.propuesta(k0), otro = TECLAS.L.find((t) => t.abre === 36).id;

await caso("abre con el Do que propone la app y entra a lo ancho del teléfono", async () => { es(await prendidos(), [...ini].sort().join()); es(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); await foto("inicio"); });
await caso("«Así la toco» se ve sin desplazar la pantalla y la barra no lo tapa", async () => { const a = await p.locator("#asi").boundingBox(), b = await p.locator("#pie").boundingBox(); es(a.y + a.height <= b.y, true, `${a.y + a.height} / ${b.y}`); });
await caso("todos los botones se pueden tocar en las dos manos y los dos fuelles", async () => {
  for (const m of ["L", "R"]) { await p.locator(`#mano [data-v=${m}]`).tap(); for (const t of TECLAS[m]) { const a = await prendidos(); await tocar(t.id); const b = await prendidos(); es(a.split(",").includes(t.id), !b.split(",").includes(t.id), t.id); await tocar(t.id); es(await prendidos(), a, t.id); } }
  await p.locator("#mano [data-v=L]").tap(); });
await caso("cambiar el bajo por el Do cercano, aclarar y confirmar: pasa al siguiente y queda marcado", async () => {
  const lejos = ini.find((i) => P.tecla("L", i).abre === 24); await tocar(lejos); await tocar(otro); es(await p.locator("#suena").textContent(), "I · Do:  Do2  Sol2  Mi3"); await p.locator("#nota").fill("el bajo cerca"); await foto("cambiada", true);
  await p.locator("#asi").tap(); es(await p.locator("#suena").textContent(), "ii · Rem:  Re1  La2  Fa3"); es(await p.locator("#grados .otra").count(), 1); es(await p.locator("#nota").inputValue(), ""); await p.locator("#asi").tap(); es(await p.locator("#grados .bien").count(), 1); });
await caso("cerrando cambia el teclado y su propuesta", async () => { await p.locator("#fuelle [data-v=cierra]").tap(); es(await prendidos(), [...P.propuesta("C-L-3-cierra-2")].sort().join()); });
await caso("no se pierde al recargar", async () => { await p.reload(); es((await p.locator("#cuenta").textContent()).startsWith("2 acordes"), true); });
await caso("enviar pide la cuenta; con la clave mala lo dice; con la buena manda", async () => {
  await p.locator("#enviar").tap(); await p.locator("#entrar").waitFor(); await p.fill("#mail", "a@b.c"); await p.fill("#clave", "mala"); await p.locator("#entrar button").tap(); await p.locator("#msg.mal").waitFor();
  await p.fill("#clave", "buena"); await p.locator("#entrar button").tap(); await p.locator("#msg.ok").waitFor();
  const e = await p.evaluate(() => window.__env); es([e.length, e[0].tipo, e[0].app, e[0].de], [1, "pedido", "bandomaps", "p"]); const l = P.leer([e[0].texto]); es(Object.keys(l).length, 2); es(l[k0].ids.includes(otro), true); es(l[k0].nota, "el bajo cerca"); es(await p.locator("#enviar").isDisabled(), true); });
await caso("después manda sólo lo nuevo; si falla no se pierde y se reintenta", async () => {
  await p.locator("#asi").tap(); await p.evaluate(() => { window.__falla = true; }); await p.locator("#enviar").tap(); await p.locator("#msg.mal").waitFor(); es(await p.locator("#enviar").isDisabled(), false);
  await p.evaluate(() => { window.__falla = false; }); await p.locator("#enviar").tap(); await p.locator("#msg.ok").waitFor(); es(await p.evaluate(() => window.__env.length), 2); es(Object.keys(P.leer([await p.evaluate(() => window.__env[1].texto)])).length, 1); });
await caso("un alumno no puede enviar", async () => { await p.evaluate(() => { window.__rol = "alumno"; }); await p.fill("#general", "x"); await p.locator("#enviar").tap(); await p.locator("#msg.mal").waitFor(); es(await p.evaluate(() => window.__env.length), 2); });
await caso("«Escuchar» no falla y no hubo errores en la página", async () => { await p.locator("#oir").tap(); await p.waitForTimeout(500); es(errores, []); });
await nav.close(); s.close();
console.log(`\n${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
