// espera-1 (23-dic-2026): que la app no se quede para siempre en «Cargando…» ni corriendo una versión vieja. Mauro mandó un video de un iPad trabado ahí, con el logo de una
// versión anterior. La entrada (Puerta.jsx) espera los archivos, la sesión y la ficha, y ninguna de esas tres esperas tiene fin si la conexión no contesta.
// Lo puro va primero (lo corre pruebas/espera.mjs con node); abajo, lo que toca la red.
import { CLAVES } from "./claves.js";

export const LIMITE_MS = 10000;            // a los 10 s se avisa y se ofrece «Reintentar»
export const AUSENTE_MS = 30 * 60 * 1000;  // al volver después de media hora se mira si hay una versión nueva
const RED_MS = 6000;

/** El archivo principal de una portada compilada (Vite le pone un hash distinto en cada versión), o "" si no lo dice. */
export const entradaDe = (html) => (/<script[^>]+src="(?:https?:\/\/[^"/]+)?(\/assets\/[^"]+\.js)"/.exec(String(html || "")) || [])[1] || "";
/** ¿La portada publicada es de otra versión que la que está corriendo? Ante la duda, no. */
export const esNueva = (mia, publicada) => !!mia && !!publicada && mia !== publicada;
/** Al volver a la app: sólo después de un rato y si no se corta nada (en el inicio, o sin haber entrado). */
export const miraAlVolver = ({ ausente, dentro, tab }) => ausente >= AUSENTE_MS && (!dentro || tab === "inicio");

const conLimite = async (ruta, opciones) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), RED_MS);
  try { return await fetch(ruta, { ...opciones, cache: "no-store", signal: c.signal }); } finally { clearTimeout(t); }
};
/** Cómo está la red: "si" | "lenta" (no llegó a contestar en RED_MS) | "no". HEAD no sale de la copia guardada, así que no engaña.
    espera-2 (26-dic-2026): una red lenta se decía «no hay internet» (el iPad de Mariano). */
export const leerRed = (e, conectado = true) => (!e ? "si" : e.name === "AbortError" && conectado ? "lenta" : "no");
export const comoEstaLaRed = async () => { try { await conLimite("/", { method: "HEAD" }); return "si"; } catch (e) { return leerRed(e, navigator.onLine !== false); } };

const mia = () => { const s = document.querySelector('script[type="module"][src*="/assets/"]'); return s ? new URL(s.src).pathname : ""; };
/** Si hay una versión nueva publicada, recarga. Una sola vez por versión: si al volver sigue la vieja, no entra en un círculo. Devuelve si recargó. */
export async function recargarSiHayNueva(sigue = () => true) {
  try {
    const r = await conLimite("/index.html");   // el service worker lo pide a la red primero
    const nueva = r.ok ? entradaDe(await r.text()) : "";
    if (!esNueva(mia(), nueva) || !sigue() || sessionStorage.getItem(CLAVES.recargada) === nueva) return false;
    sessionStorage.setItem(CLAVES.recargada, nueva); location.reload(); return true;
  } catch (e) { return false; }
}
