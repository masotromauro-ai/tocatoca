// herramientas/logo/logo.mjs — arma el logo de BandoMaps (logo-2, 22-dic-2026): el bandoneón visto de frente, con el fuelle abierto en la escala de
// colores, y adelante el pin con la nota. El color del pin dice de quién es: rojo (La) alumnos, verde (Re) profesores, azul (Do) administradores.
//   node herramientas/logo/logo.mjs            → los íconos del sitio (public/)
//   node herramientas/logo/logo.mjs <carpeta>  → además, los PNG de las dos APK en esa carpeta (ver el LEEME)
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { nc } from "../../src/shared/teoria/color.js";

const aca = (p) => fileURLToPath(new URL(p, import.meta.url));
const { chromium } = createRequire(import.meta.url)("playwright");
export const COLOR = { alumno: nc("A"), profesor: nc("D"), admin: nc("C") };   // las notas de la paleta NC
const GOTA = "M0 0C0 0 -132 -160 -132 -282A132 132 0 0 1 132 -282C132 -160 0 0 0 0Z";

// Del rojo al rosa, en orden de arcoíris: son colores de la paleta NC, salvo el azul, aclarado para que se lea sobre el cuero negro.
const ESCALA = ["#cd2821", "#dc7212", "#f1b302", "#91a51e", "#357a25", "#23879f", "#2a4fa8", "#672e87", "#da4571"].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const CUERO = [38, 32, 31], TINTE = 0.8;   // cuánto color toma el cuero (0 = negro; Mauro eligió 0,8)
const mezcla = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), rgb = (c) => `rgb(${c.map(Math.round).join(",")})`, rad = (g) => g * Math.PI / 180;
const tono = (t) => { const x = t * (ESCALA.length - 1), i = Math.min(ESCALA.length - 2, Math.floor(x)); return mezcla(ESCALA[i], ESCALA[i + 1], x - i); };

const F = { cx: 256, cy: 372, r1: 96, r2: 262, a0: rad(-160), a1: rad(-20), pliegues: 21, caja: 46 };   // el abanico: centro, radios, ángulos
function bandoneon({ cx, cy, r1, r2, a0, a1, pliegues, caja }) {
  const P = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)].map((x) => x.toFixed(2)).join(" "), d = (a1 - a0) / pliegues, z = 6;
  let fuelle = "", punteras = "";
  for (let i = 0; i < pliegues; i++) {   // cada pliegue: una cara con luz y otra en sombra
    const a = a0 + i * d, m = a + d / 2, b = a + d, c = mezcla(CUERO, tono((i + .5) / pliegues), TINTE);
    const cara = (x, y, k) => `<path d="M${P(x === m ? r1 : r1 + 3, x)}L${P(x === m ? r2 : r2 - z, x)}L${P(y === m ? r2 : r2 - z, y)}L${P(y === m ? r1 : r1 + 3, y)}Z" fill="${rgb(k)}"/>`;
    fuelle += cara(a, m + d * .02, mezcla(c, [255, 244, 225], .13)) + cara(m, b + d * .02, mezcla(c, [0, 0, 0], .42));
    punteras += `<path d="M${P(r2 - 13, m)}L${P(r2, m)}" stroke="#d9c9a4" stroke-opacity=".55" stroke-width="2.2"/>`;
  }
  const h = r2 - r1 + 10;   // las cajas, de madera lisa: de frente los botones no se ven
  const madera = (a, x) => `<g transform="translate(${cx} ${cy}) rotate(${a * 180 / Math.PI + 90})"><rect x="${x}" y="${-(r2 + 5)}" width="${caja}" height="${h}" rx="5" fill="url(#madera)"/><rect x="${x + 1}" y="${-(r2 + 4)}" width="${caja - 2}" height="${h - 2}" rx="4" fill="none" stroke="#e8b98a" stroke-opacity=".22" stroke-width="1.5"/></g>`;
  const volumen = `<path d="M${P(r1, a0)}L${P(r2, a0)}A${r2} ${r2} 0 0 1 ${P(r2, a1)}L${P(r1, a1)}A${r1} ${r1} 0 0 0 ${P(r1, a0)}Z" fill="url(#vol)"/>`;
  return madera(a0, -caja) + madera(a1, 0) + fuelle + punteras + volumen;
}

// r: las esquinas (0 = cuadrado entero, lo recorta el aparato); todo: cuánto se achica el dibujo para entrar en el círculo del medio
// campo: [arriba, abajo], el fondo de color de los dos íconos separados (alumno.html y administrador.html); sin él, el cuero negro
export function svg({ color, r = 112, todo = 1, campo = ["#2a282b", "#0c0b0d"] }, px) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 512 512"><defs>
<radialGradient id="fondo" cx=".5" cy=".38" r=".8"><stop stop-color="${campo[0]}"/><stop offset="1" stop-color="${campo[1]}"/></radialGradient>
<linearGradient id="madera" x2="0" y2="1"><stop stop-color="#5b2a1a"/><stop offset=".45" stop-color="#3b170d"/><stop offset="1" stop-color="#200a06"/></linearGradient>
<radialGradient id="vol" gradientUnits="userSpaceOnUse" cx="${F.cx}" cy="${F.cy}" r="${F.r2}"><stop offset=".36" stop-opacity=".6"/><stop offset=".72" stop-opacity=".08"/><stop offset=".9" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-opacity=".25"/></radialGradient>
<linearGradient id="g" x1=".2" x2=".8" y2="1"><stop stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity=".28"/></linearGradient>
<clipPath id="m"><rect width="512" height="512" rx="${r}"/></clipPath><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter></defs>
<g clip-path="url(#m)"><rect width="512" height="512" fill="url(#fondo)"/><g transform="translate(256 256) scale(${todo}) translate(-256 -256)">
<g transform="translate(256 256) scale(.88) translate(-256 -256)"><ellipse cx="256" cy="300" rx="200" ry="70" opacity=".5" filter="url(#s)"/>${bandoneon(F)}</g>
<g transform="translate(256 440) scale(.68)"><path d="${GOTA}" transform="translate(8 16)" opacity=".7" filter="url(#b)"/><path d="${GOTA}" fill="${color}" stroke="#f6f0e4" stroke-width="11" stroke-linejoin="round"/><path d="${GOTA}" fill="url(#g)"/>
<g fill="#f6f0e4"><ellipse cx="-24" cy="-228" rx="40" ry="29" transform="rotate(-22 -24 -228)"/><path d="M4 -236V-372h11c4 34 56 44 48 104c-12-30-36-38-48-38V-236Z"/></g></g></g></g></svg>`;
}
const SEGURO = { r: 0, todo: 0.82 }, SEGURO_APK = { r: 0, todo: 0.65 };   // Android recorta más que el navegador

const lista = [["fuelle-96", { color: COLOR.alumno }, 96], ["fuelle-profesor-96", { color: COLOR.profesor }, 96], ["fuelle-admin-96", { color: COLOR.admin }, 96],
  ["fuelle-192", { color: COLOR.alumno }, 192], ["fuelle-512", { color: COLOR.alumno }, 512], ["fuelle-512-maskable", { color: COLOR.alumno, ...SEGURO }, 512],
  ["apple-touch-icon", { color: COLOR.alumno, r: 0 }, 180]].map(([f, o, px]) => [aca(`../../public/${f}.png`), o, px]);
// iconos-1 (26-dic-2026): los dos íconos del teléfono, con el fondo entero de su color para que no se confundan
for (const [quien, campo] of [["alumno", ["#f08a80", "#b3231c"]], ["admin", ["#7fa6ff", "#173c9c"]]])
  for (const [f, o, px] of [["180", {}, 180], ["512", {}, 512], ["512-maskable", SEGURO, 512]]) lista.push([aca(`../../public/icono-${quien}-${f}.png`), { color: COLOR[quien], campo, ...o, r: 0 }, px]);
const apk = process.argv[2];
if (apk) for (const [quien, rol] of [["alumno", "alumno"], ["docente", "profesor"]]) lista.push([`${apk}/${quien}-lleno.png`, { color: COLOR[rol] }, 512], [`${apk}/${quien}-adaptable.png`, { color: COLOR[rol], ...SEGURO_APK }, 512]);
const nav = await chromium.launch(), pag = await nav.newPage();
for (const [f, o, px] of lista) {
  await pag.setViewportSize({ width: px, height: px });
  await pag.setContent(`<style>*{margin:0}svg{display:block}</style>${svg(o, px)}`);
  await pag.screenshot({ path: f, omitBackground: true }); console.log(f, fs.statSync(f).size);
}
await nav.close();
