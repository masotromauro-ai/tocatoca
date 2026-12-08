// subir.mjs — sube la grabación de una canción a canciones/{id}/acompanamiento (reglas v15 de BandoMaps; las reglas tienen que estar publicadas).
// Uso (desde cualquier carpeta):  node subir.mjs <carpeta con acomp.m4a y marcas.json> <id de la canción en la base> <semitonos> "<nota>" [--aplicar]
// Sin --aplicar sólo comprueba (la canción existe, cuántos trozos). Los trozos de audio van SIN copia en `_historial` (duplicarían el audio); la meta va con copia.
// Necesita el repo `datos` al lado de este (herramientas/firestore.mjs: la sesión del agente) — override con DATOS=/ruta/a/datos.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const datos = process.env.DATOS || path.resolve(import.meta.dirname, "../../../datos");
const { PROYECTOS, entrar, escribir, leerUno } = await import(pathToFileURL(path.join(datos, "herramientas/firestore.mjs")).href);
const [, , carpeta, id, semitonos, nota, aplicar] = process.argv;
if (!carpeta || !id || semitonos === undefined || !nota) { console.error('uso: node subir.mjs <carpeta> <id> <semitonos> "<nota>" [--aplicar]'); process.exit(2); }
const cfg = PROYECTOS.harmonia, sesion = await entrar(cfg);
const b64 = fs.readFileSync(path.join(carpeta, "acomp.m4a")).toString("base64");
const m = JSON.parse(fs.readFileSync(path.join(carpeta, "marcas.json"), "utf8"));
const n = Math.ceil(b64.length / 650000), trozo = Math.ceil(b64.length / n);   // tope de la regla: 900.000 caracteres por trozo; un documento no pasa de 1 MiB
const uid = sesion.uid || sesion.localId; if (!uid) throw new Error("sin uid de sesión");
const meta = { tipo: "grabacion", partes: n, desde: m.desde, marcas: m.marcas, semitonos: Number(semitonos), mime: "audio/mp4", dur: Math.round(m.dur * 100) / 100, nota: String(nota).slice(0, 400), por: uid, en: Date.now() };
console.log("canción:", (await leerUno(cfg, sesion, "canciones", id)) ? "existe" : "NO EXISTE", "· trozos:", n, "· marcas:", m.marcas.length);
if (aplicar !== "--aplicar") process.exit(0);
const col = "canciones/" + id + "/acompanamiento";
for (let i = 0; i < n; i++) { await escribir({ ...cfg, historial: false }, sesion, col, String(i), { i, datos: b64.slice(i * trozo, (i + 1) * trozo) }); console.log("  trozo", i); }
await escribir(cfg, sesion, col, "meta", meta); console.log("  meta");
