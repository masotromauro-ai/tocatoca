/* acordes/acordes.js — la cuenta de «Tus posiciones de acordes» (acordes-1, 22-dic-2026, Mauro: «un lugar donde él pueda editar o decir cómo las armaría… que toque los
   botones… si es abriendo, si es cerrando… y las cargue»). Página PROVISORIA para el profesor. Sin pantalla ni red: banco pruebas/acordes.mjs.
   Lo que se marca viaja por «Programación» (`soporte/`, reglas v22, sin reglas nuevas): texto que se lee en el panel y que `leer` vuelve a convertir en botones. */
import { TECLAS, ACORDES, RAICES } from "./datos.js";
export const VERSION = "acordes-1";
export const MARCA = "POSICIONES DE ACORDES";
const MAX = 1900;   // `soporte` admite 2000 caracteres por aviso
const NOTAS = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
export const nombre = (midi) => NOTAS[midi % 12] + (Math.floor(midi / 12) - 1);
export const clave = (p) => [p.raiz, p.mano, p.tipo, p.fuelle, p.grado].join("-");
export const partes = (k) => { const [raiz, mano, tipo, fuelle, grado] = k.split("-"); return { raiz, mano, tipo, fuelle, grado: Number(grado) }; };
export const propuesta = (k) => ACORDES[k][2].split(" ");
export const tecla = (mano, id) => TECLAS[mano].find((t) => t.id === id);
/** Los botones de grave a agudo. */
export const enOrden = (k, ids) => { const p = partes(k); return [...ids].filter((id) => tecla(p.mano, id)).sort((a, b) => tecla(p.mano, a)[p.fuelle] - tecla(p.mano, b)[p.fuelle]); };
export const notasDe = (k, ids) => { const p = partes(k); return enOrden(k, ids).map((id) => nombre(tecla(p.mano, id)[p.fuelle])); };
const igual = (a, b) => [...a].sort().join() === [...b].sort().join();
export const cambiada = (k, r) => !!r && !igual(r.ids, propuesta(k));
/** Notas marcadas que no son del acorde que propone la app (se avisa, no se impide). En la izquierda con séptima la app no usa la quinta: también vale. */
export function ajenas(k, ids) {
  const p = partes(k), der = clave({ ...p, mano: "R", tipo: p.tipo }), de = new Set(propuesta(der).map((id) => tecla("R", id)[p.fuelle] % 12));
  return enOrden(k, ids).map((id) => tecla(p.mano, id)[p.fuelle]).filter((m) => !de.has(m % 12)).map(nombre);
}
/** El que sigue: los siete grados, después cerrando, después la otra clase de acorde y la otra mano. null al terminar los 56 de esa tonalidad. */
export function siguiente(k) {
  const p = partes(k);
  if (p.grado < 6) return clave({ ...p, grado: p.grado + 1 });
  if (p.fuelle === "abre") return clave({ ...p, fuelle: "cierra", grado: 0 });
  if (p.tipo === "3") return clave({ ...p, tipo: "7", fuelle: "abre", grado: 0 });
  if (p.mano === "L") return clave({ ...p, mano: "R", tipo: "3", fuelle: "abre", grado: 0 });
  return null;
}
const sana = (t, n) => String(t || "").replace(/\s+/g, " ").trim().slice(0, n);
/** Un renglón por acorde: «Do | izq | triada | abre | I Do: Do1 Sol2 Mi3 [L33 L04 L10] cambiada // nota». */
export function renglon(k, r) {
  const p = partes(k), [rom, nom] = ACORDES[k], ids = enOrden(k, r.ids);
  return `${p.raiz} ${p.mano === "L" ? "izq" : "der"} ${p.tipo === "7" ? "septima" : "triada"} ${p.fuelle} ${rom} ${nom}: ${notasDe(k, r.ids).join(" ")} [${ids.join(" ")}] ${cambiada(k, r) ? "CAMBIADA" : "ok"}${sana(r.nota, 200) ? " // " + sana(r.nota, 200) : ""}`;
}
/** Los textos a mandar (cada uno entra en un aviso). `resp`: {clave: {ids, nota}}; `general`: lo que quiso aclarar para todos. */
export function textos(resp, general = "") {
  const orden = (k) => { const p = partes(k); return RAICES.findIndex((r) => r[0] === p.raiz) * 1000 + (p.mano === "R" ? 500 : 0) + (p.tipo === "7" ? 100 : 0) + (p.fuelle === "cierra" ? 10 : 0) + p.grado; };
  const l = Object.keys(resp).filter((k) => ACORDES[k]).sort((a, b) => orden(a) - orden(b)).map((k) => renglon(k, resp[k]));
  if (sana(general, 1500)) l.unshift("EN GENERAL: " + sana(general, 1500));
  const t = []; let a = "";
  for (const r of l) { if (a && (a + "\n" + r).length > MAX - 60) { t.push(a); a = ""; } a = a ? a + "\n" + r : r; }
  if (a) t.push(a);
  return t.map((x, i) => `${MARCA} (${i + 1} de ${t.length})\n${x}`);
}
/** De vuelta: los avisos → {clave: {ids, nota}}. Lo usa el chat de programación. */
export function leer(lista) {
  const r = {};
  for (const m of lista.join("\n").matchAll(/^(\S+) (izq|der) (triada|septima) (abre|cierra) (\S+) \S+: .*?\[([LR\d ]*)\] (?:ok|CAMBIADA)(?: \/\/ (.*))?$/gm)) {
    const [, raiz, h, t, fuelle, rom, ids, nota] = m, base = { raiz, mano: h === "izq" ? "L" : "R", tipo: t === "septima" ? "7" : "3", fuelle };
    for (let g = 0; g < 7; g++) { const k = clave({ ...base, grado: g }); if (ACORDES[k] && ACORDES[k][0] === rom) r[k] = { ids: ids.split(" ").filter(Boolean), nota: nota || "" }; }
  }
  return r;
}
