// public/idioma/pagina.js (idioma-1, 22-dic-2026) — lo que cargan las páginas sueltas (registro, usuarios, práctica, gestos, El Código): pone «Español | English» al pie
// y, si se eligió inglés, prende la traducción. Va aparte de cada página: si no baja, la página anda igual, en castellano.
import { iniciar, ponerSelector } from "./idioma.js";
export const VERSION = "idioma-pagina-1";

const caja = document.createElement("div");
caja.style.cssText = "display:flex;gap:2px;width:max-content;margin:28px auto 20px;padding:3px;border:1px solid #26262a;border-radius:11px;background:#0b0b0c";
ponerSelector(caja);
(document.querySelector("main") || document.body).append(caja);
iniciar();
