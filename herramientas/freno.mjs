// herramientas/freno.mjs — EL FRENO (26-dic-2026, Mauro: «Sube el freno»): corre en Vercel ANTES de compilar (`npm run build`). Si algo de acá falla, la compilación
// falla, Vercel no publica y los alumnos siguen con la versión anterior, que andaba. Sello: freno-1.   node herramientas/freno.mjs
//
// Tres revisiones a la vez, sin navegador y sin red (menos de un minuto):
//   1. que cada archivo de public/ se pueda leer: un error de sintaxis ahí deja la página en blanco y la compilación no lo ve (public/ se copia tal cual);
//   2. que cada pantalla se pueda dibujar, como alumno, profesor y administrador: atrapa lo que se rompe al abrirla;
//   3. los bancos que cuidan lo que usa un alumno (BANCOS).
// Lo que es orden de la casa y no rompe nada (el largo de un archivo, una traducción que falta) NO frena: lo mira el chat de Mauro en la ronda.
// Los bancos con navegador no corren en Vercel: siguen siendo parte de la verificación de cada chat (CLAUDE.md).
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const BANCOS = ["indefinidos", "accesos", "acordeon", "afinacion", "calibraciones", "cancion", "capas", "clases", "codigo", "integrantes", "compases", "contenido", "dosmanos", "estadisticas", "estudio", "gestos", "guiada", "habilitaciones", "inclinado", "melodia",
  "latencia", "lenguetas", "medir", "mensajes", "muestras", "niveles", "partitura", "plataforma", "probar", "puerta", "registro", "sonidos", "teoria", "timbre", "usuarios", "voicings"];

const correr = (args, raiz) => new Promise((ok) => execFile(process.execPath, args, { cwd: raiz, timeout: 120000, maxBuffer: 2e7 }, (e, sal, err) => ok({ mal: !!e, texto: `${sal}\n${err}`.trim() })));
/** Los .js de una carpeta, con las de adentro. */
export function archivosJs(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? archivosJs(path.join(dir, d.name)) : /\.m?js$/.test(d.name) ? [path.join(dir, d.name)] : []));
}
/** Las tareas a revisar: [{ nombre, args }]. */
export function tareas(raiz = RAIZ) {
  return [
    { nombre: "las pantallas se dibujan", args: ["herramientas/pantallas.mjs"] },
    ...BANCOS.map((b) => ({ nombre: "banco " + b, args: [`pruebas/${b}.mjs`] })),
    ...archivosJs(path.join(raiz, "public")).map((f) => ({ nombre: "se lee " + path.relative(raiz, f), args: ["--check", f] })),
  ];
}
/** Corre todo de a varios; devuelve lo que falló. */
export async function frenar(lista, raiz = RAIZ, aLaVez = Math.max(2, Math.min(4, os.availableParallelism()))) {
  const cola = [...lista], fallas = [];
  await Promise.all(Array.from({ length: aLaVez }, async () => { for (let t; (t = cola.shift());) { const r = await correr(t.args, raiz); if (r.mal) fallas.push({ ...t, texto: r.texto }); } }));
  return fallas;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t0 = Date.now(), lista = tareas(), fallas = await frenar(lista), s = Math.round((Date.now() - t0) / 1000);
  for (const f of fallas) console.error(`\n✖ ${f.nombre}\n${f.texto.split("\n").slice(-12).join("\n")}`);
  if (fallas.length) { console.error(`\nFRENO: ${fallas.length} de ${lista.length} revisiones fallaron. No se publica: el sitio sigue con la versión anterior.\n`); process.exit(1); }
  console.log(`Freno: ${lista.length} revisiones bien, en ${s} s.`);
}
