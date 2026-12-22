// herramientas/acordes-datos.mjs — arma public/acordes/datos.js: el teclado y las posiciones que hoy propone la app para los acordes de las doce escalas mayores.
// public/ no puede importar de src/, por eso se genera. Se vuelve a correr si cambian los botones o las reglas de voicing:  node herramientas/acordes-datos.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { BTN_SIZE, DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { contexto, RAICES_MAYOR } from "../src/shared/bandoneon/guiada.js";
import { itemsMano } from "../src/shared/bandoneon/tablas.js";
import { estudio } from "../src/shared/bandoneon/estudio.js";
import { CHROMATIC, nombreLat } from "../src/shared/teoria/notas.js";
import { nc } from "../src/shared/teoria/color.js";

export function armar() {
  const teclas = {}, acordes = {};
  for (const [m, d] of [["L", DEFS_L], ["R", DEFS_R]]) {
    const a = itemsMano(d, "abre"), c = itemsMano(d, "cierra");
    teclas[m] = d.map((b, i) => ({ id: b.id, x: b.x, y: b.y, abre: a[i].midi, cierra: c[i].midi }));
  }
  for (const root of RAICES_MAYOR) for (const f of ["abre", "cierra"]) {
    const ctx = contexto(DEFS_L, DEFS_R, f);
    for (const h of ["L", "R"]) for (const s of ["3", "7"]) estudio(ctx, { tipo: "mayor", root, mano: h === "L" ? "R" : "L", sept: s === "7" }).pasos.slice(0, 7)
      .forEach((p, g) => { acordes[[root, h, s, f, g].join("-")] = [p.romano, p.nombre, p.acorde.map((n) => n.id).join(" ")]; });
  }
  return `// GENERADO por herramientas/acordes-datos.mjs: no se edita a mano. «acordes»: tonalidad-mano-tipo-fuelle-grado → [romano, nombre, botones que propone la app].
export const VERSION = "acordes-datos-1";
export const TAM = ${BTN_SIZE};
export const COLORES = ${JSON.stringify(CHROMATIC.map((n) => nc(n)))};
export const RAICES = ${JSON.stringify(RAICES_MAYOR.map((r) => [r, nombreLat(r)]))};
export const TECLAS = ${JSON.stringify(teclas)};
export const ACORDES = ${JSON.stringify(acordes).replace(/\],/g, "],\n")};
`;
}
const destino = fileURLToPath(new URL("../public/acordes/datos.js", import.meta.url));
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(destino, armar()); console.log("listo", fs.statSync(destino).size, "bytes"); }
