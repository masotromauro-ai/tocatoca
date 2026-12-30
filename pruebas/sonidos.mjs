// node pruebas/sonidos.mjs — el segundo bandoneón (sonidos-1), sin navegador: elegirlo, bajarlo de una base de mentira y volver al de siempre
import fs from "node:fs";
const guarda = new Map(); globalThis.localStorage = { getItem: (k) => (guarda.has(k) ? guarda.get(k) : null), setItem: (k, v) => guarda.set(k, String(v)), removeItem: (k) => guarda.delete(k) };
const raiz = new URL("..", import.meta.url).pathname;
// Un audio de mentira: cada «grabación» es un texto con su nombre
const deco = async (ab) => { const id = new TextDecoder().decode(ab), d = Float32Array.from([0.1, -0.2, 0.5]); return { id, numberOfChannels: 1, getChannelData: () => d }; };
globalThis.window = { addEventListener() {}, AudioContext: class { constructor() { this.state = "running"; } decodeAudioData(ab) { return deco(ab); } } };
const indice = JSON.parse(fs.readFileSync(raiz + "public/muestras/indice.json", "utf8"));
globalThis.fetch = async (u) => { const f = String(u).split("/").pop(); return { json: async () => indice, arrayBuffer: async () => new TextEncoder().encode("hoy:" + f).buffer }; };
const A = await import("../src/shared/audio/audio.js"), S = await import("../src/shared/audio/sonidos.js"), { CLAVES } = await import("../src/shared/claves.js"), { DEFS_L, DEFS_R } = await import("../src/shared/bandoneon/layouts.js");
let bien = 0, mal = 0; const ok = (c, t) => { if (c) bien++; else { mal++; console.log("✖ " + t); } }, espera = async (f) => { for (let i = 0; i < 200 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); };

const NOTAS = []; for (let m = 36; m <= 95; m++) if (![37, 51, 91, 92, 94].includes(m)) NOTAS.push(m);
const parte = (l) => JSON.stringify(Object.fromEntries(l.map((m) => [m, Buffer.from("nuevo:" + m).toString("base64")])));
const PARTES = { v1: JSON.stringify({ partes: ["a", "b"], notas: NOTAS.map((m) => ({ m, d: m < 60 ? "a" : "b", desde: 1, hasta: 2.15 })) }), a: parte(NOTAS.filter((m) => m < 60)), b: parte(NOTAS.filter((m) => m >= 60)) };
let pedidos = [], corte = false; const base = (v = "v1") => ({ version: async () => v, parte: async (id) => { pedidos.push(id); if (corte) throw new Error("corte"); return PARTES[id]; } });
const idDe = (m) => m && m.buf.id;

await A.precargarMuestras();
const PC = { DO: 0, "DO#": 1, RE: 2, "RE#": 3, MI: 4, FA: 5, "FA#": 6, SOL: 7, "SOL#": 8, LA: 9, "LA#": 10, SI: 11 }, TECLAS = [];
for (const b of [...DEFS_L, ...DEFS_R]) for (const f of ["abre", "cierra"]) if (PC[b[f]] !== undefined) TECLAS.push({ mano: b.id[0] === "L" ? "izq" : "der", f, id: b.id, midi: 12 * (b["oct_" + f] + 1) + PC[b[f]] });
const hoy = () => TECLAS.every((t) => String(idDe(A.buscarMuestra(t.mano, t.f, t.id))).startsWith("hoy:"));
ok(TECLAS.length === 142 && hoy(), "de entrada, los 142 suenan con las muestras de siempre");
ok(!S.estado().hay, "sin cuenta no se ofrece");

const nadie = S.conectar(base(null)); await new Promise((r) => setTimeout(r, 20)); ok(!S.estado().hay && !pedidos.length, "a quien no lo tiene en su cuenta no se le ofrece ni baja nada"); nadie();
let suelta = S.conectar(base()); await espera(() => S.estado().hay);
ok(S.estado().elegido === "clasico" && !pedidos.length && hoy(), "a quien lo tiene se le ofrece, sigue el clásico y no se baja nada");

corte = true; S.elegir("grave"); await espera(() => S.estado().va === "falla");
ok(S.estado().va === "falla" && hoy(), "si no baja lo dice, y sigue sonando el de siempre");
corte = false; pedidos = []; S.elegir("grave"); ok(S.estado().va === "bajando" && hoy(), "mientras baja, suena el de siempre");
await espera(() => S.estado().va === "listo"); ok(pedidos.sort().join() === "a,b,v1", "baja el índice y sus dos partes, una vez: " + pedidos);
const malas = TECLAS.filter((t) => { const m = A.buscarMuestra(t.mano, t.f, t.id), real = t.midi + A.OCTAVA_REAL, n = Number(String(idDe(m)).split(":")[1]); return !String(idDe(m)).startsWith("nuevo:") || !A.muestraVale(m, t.midi) || Math.abs(n * 1 + 12 * Math.log2(m.rate) - real) > 1e-6 || Math.abs(n - real) > 1; });
ok(!malas.length, "cada botón, abriendo y cerrando, suena en su altura con el nuevo (corrido un semitono como mucho): " + JSON.stringify(malas.slice(0, 3)));
{ const m = A.muestraPorAltura(48); ok(idDe(m) === "nuevo:60" && m.rate === 1 && m.loopStart === 1 && m.loopEnd === 2.15, "también las notas que se piden por altura (ejercicios, acordes)"); }
ok(Math.abs(A.muestraPorAltura(48).buf.getChannelData(0)[2] - 0.707) < 1e-3, "queda al volumen de las de siempre");
A.setTimbre("sintetizador"); ok(A.muestraPorAltura(48) === null, "con el sintetizador elegido no se cuela"); A.setTimbre("bandoneon");
ok(guarda.get(CLAVES.sonido) === "grave", "la elección queda en el aparato");

S.elegir("clasico"); ok(hoy() && S.estado().va === "listo", "volver al clásico es al instante");
pedidos = []; S.elegir("grave"); ok(!hoy() && !pedidos.length, "y el nuevo también: no se vuelve a bajar");
suelta(); ok(hoy() && !S.estado().hay, "al salir de la cuenta vuelve el de siempre");
suelta = S.conectar(base()); await espera(() => S.estado().hay && S.estado().va === "listo" && !hoy()); ok(!hoy(), "al volver a entrar sigue lo elegido"); suelta();

{ const leidos = [], F = { doc: (_d, ...p) => p.join("/"), getDocFromCache: async (r) => { if (r.endsWith("/a")) return { exists: () => true, data: () => ({ js: "copia" }) }; throw new Error("no está"); }, getDoc: async (r) => { leidos.push(r); return { exists: () => true, data: () => ({ v: "v9", js: "base" }) }; } }, d = S.desdeFirestore({ F, db: {} });
  ok((await d.version()) === "v9" && (await d.parte("a")) === "copia" && (await d.parte("b")) === "base" && leidos.join() === "codigo/bandoneon-2,codigo/bandoneon-2/partes/b", "lo que ya está en el aparato no se vuelve a leer de la base"); }
ok(!fs.readdirSync(raiz + "public", { recursive: true }).some((f) => /bandoneon-2|sonido-grave/.test(String(f))) && /bandone[oó]n «Más grave»/.test(fs.readFileSync(raiz + "LICENSE", "utf8")), "el audio no está en el repositorio, y LICENSE dice de quién es");
console.log(`sonidos: ${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
