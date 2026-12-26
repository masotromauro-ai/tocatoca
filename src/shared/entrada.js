// entrada-1 de los íconos (iconos-1, 26-dic-2026, Mauro: «dos iconos separados… hacer clic y entrar directamente como alumno y hacer clic y entrar directamente como administrador»).
// public/alumno.html y public/administrador.html se agregan a la pantalla de inicio; cada ícono abre /?entra=alumno o /?entra=administrador. Acá se lee por cuál se entró.
// Vive en sessionStorage: dura mientras la app está abierta (aunque se pase por Cuentas y se vuelva) y no se mezcla con el otro ícono ni con el navegador.
// Sólo ordena lo que se VE: el rol lo sigue diciendo la cuenta. Un alumno que use el ícono de administrador ve lo suyo.
import { CLAVES } from "./claves.js";

const VALEN = ["alumno", "administrador"];

/** "alumno" | "administrador" | "" */
export function entradaDe(busqueda, guardada) {
  const m = /[?&]entra=(\w+)/.exec(busqueda || "");
  if (m && VALEN.includes(m[1])) return m[1];
  return VALEN.includes(guardada) ? guardada : "";
}

/** Por qué ícono se entró, y lo recuerda mientras la app siga abierta. */
export function entrada() {
  let g = ""; try { g = sessionStorage.getItem(CLAVES.entra) || ""; } catch (e) {}
  const e = entradaDe(typeof location === "undefined" ? "" : location.search, g);
  if (e && e !== g) { try { sessionStorage.setItem(CLAVES.entra, e); } catch (x) {} }
  return e;
}

/** El nivel con que se mira la app desde el ícono de alumno; queda en el aparato. */
export const nivelDelIcono = () => { try { return localStorage.getItem(CLAVES.nivelIcono) || "inicial"; } catch (e) { return "inicial"; } };
export const guardarNivelDelIcono = (n) => { try { localStorage.setItem(CLAVES.nivelIcono, n); } catch (e) {} };
