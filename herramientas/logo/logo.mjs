// herramientas/logo/logo.mjs — arma el logo de BandoMaps (logo-1, 22-dic-2026): la botonera del bandoneón es el mapa y el pin marca una nota.
//   node herramientas/logo/logo.mjs            → los íconos del sitio (public/)
//   node herramientas/logo/logo.mjs <carpeta>  → además, los PNG de las dos APK en esa carpeta (ver el LEEME)
// teclado-nat.jpg y teclado-col.jpg salen de una foto propia de un bandoneón de la casa: la madera y el lugar de cada botón son los de la foto; los botones,
// redibujados sin desgaste. El color del pin y del botón marcado es el de su nota ABRIENDO (la paleta NC): La (R20) en el sitio y los alumnos, Re (R15) en profesores.
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { DEFS_R } from "../../src/shared/bandoneon/layouts.js";
import { itemsMano } from "../../src/shared/bandoneon/tablas.js";
import { CHROMATIC } from "../../src/shared/teoria/notas.js";
import { nc } from "../../src/shared/teoria/color.js";

const aca = (p) => fileURLToPath(new URL(p, import.meta.url));
const { chromium } = createRequire(import.meta.url)("playwright");
const foto = (k) => "data:image/jpeg;base64," + fs.readFileSync(aca(`teclado-${k}.jpg`)).toString("base64");
const FOTO = { nat: foto("nat"), col: foto("col") }, X0 = 250, Y0 = 250, ANCHO = 1050, ALTO = 1600;   // el recorte que se guardó de la foto (1500 × 2000)
const CARA = { R20: [726, 1180], R15: [779, 1435] };   // el centro de la cara de cada botón, en la foto
const GOTA = "M0 0C0 0 -132 -160 -132 -282A132 132 0 0 1 132 -282C132 -160 0 0 0 0Z";

// ty: dónde cae la punta; z: cuánto se acerca el teclado; e: el tamaño del pin; r: las esquinas (0 = cuadrado entero, lo recorta el aparato)
export function svg({ id, ty, z, e, r }, px) {
  const [cx, cy] = CARA[id], it = itemsMano(DEFS_R, "abre").find((i) => i.b.id === id), color = nc(CHROMATIC[it.midi % 12]), R = (43 + (cx + 19 - 500) * 0.0165) * z;
  const im = (k, extra = "") => `<image href="${FOTO[k]}" x="${256 - (cx - X0) * z}" y="${ty - (cy - Y0) * z}" width="${ANCHO * z}" height="${ALTO * z}" ${extra}/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 512 512"><defs>
<radialGradient id="o" gradientUnits="userSpaceOnUse" cx="256" cy="${ty}" r="430"><stop offset="0" stop-opacity="0"/><stop offset=".25" stop-opacity=".22"/><stop offset="1" stop-opacity=".45"/></radialGradient>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity=".25"/></linearGradient>
<clipPath id="c"><circle cx="256" cy="${ty}" r="${R + 1}"/></clipPath><clipPath id="m"><rect width="512" height="512" rx="${r}"/></clipPath><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="11"/></filter></defs>
<g clip-path="url(#m)"><rect width="512" height="512" fill="#2a0c07"/>${im("nat")}<rect width="512" height="512" fill="url(#o)"/>${im("col", 'clip-path="url(#c)"')}
<circle cx="256" cy="${ty}" r="${R + 10 * e}" fill="none" stroke="#fffaf0" stroke-width="${10 * e}"/>
<g transform="translate(256 ${ty}) scale(${e})"><path d="${GOTA}" transform="translate(16 12)" opacity=".6" filter="url(#b)"/><path d="${GOTA}" fill="${color}" stroke="#fffaf0" stroke-width="16" stroke-linejoin="round"/><path d="${GOTA}" fill="url(#g)"/>
<g fill="#fffaf0"><ellipse cx="-24" cy="-228" rx="42" ry="31" transform="rotate(-22 -24 -228)"/><path d="M2 -236V-372h16c4 34 56 44 48 104c-12-30-36-38-48-38V-236Z"/></g></g></g></svg>`;
}
const LLENO = { ty: 416, z: 0.74, e: 0.88 };        // el ícono de siempre
const SEGURO = { ty: 382, z: 0.54, e: 0.64, r: 0 };  // el que recorta el aparato: el pin entra entero en el círculo del medio

const lista = [["../../public/pin-96.png", { id: "R20", ...LLENO, r: 112 }, 96], ["../../public/pin-192.png", { id: "R20", ...LLENO, r: 112 }, 192], ["../../public/pin-512.png", { id: "R20", ...LLENO, r: 112 }, 512],
  ["../../public/pin-512-maskable.png", { id: "R20", ...SEGURO }, 512], ["../../public/apple-touch-icon.png", { id: "R20", ...LLENO, r: 0 }, 180]].map(([f, o, px]) => [aca(f), o, px]);
const apk = process.argv[2];
if (apk) for (const [quien, id] of [["alumno", "R20"], ["docente", "R15"]]) lista.push([`${apk}/${quien}-lleno.png`, { id, ...LLENO, r: 112 }, 512], [`${apk}/${quien}-adaptable.png`, { id, ...SEGURO }, 512]);
const nav = await chromium.launch(), pag = await nav.newPage();
for (const [f, o, px] of lista) {
  await pag.setViewportSize({ width: px, height: px });
  await pag.setContent(`<style>*{margin:0}svg{display:block}</style>${svg(o, px)}`);
  await pag.evaluate(() => Promise.all([...document.querySelectorAll("image")].map((i) => { const x = new Image(); x.src = i.getAttribute("href"); return x.decode(); })));
  await pag.screenshot({ path: f, omitBackground: true }); console.log(f, fs.statSync(f).size);
}
await nav.close();
