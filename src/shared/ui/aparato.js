// aparato-1 (10-dic-2026, Mauro: «intensificar el bloqueo de acciones emergentes… dentro de Safari para la iPad, porque aparecen carteles que detectan la intervención
// en la pantalla y quieren salir del modo de pantalla completa… interrumpiendo los ejercicios»). Qué aparato es y cómo está abierta la app. Puro (recibe lo que haga falta).
//
// Por qué importa: en el iPad, la «pantalla completa» de Safari (requestFullscreen) muestra su ✕ y se sale con un deslizamiento desde arriba, y arriba al medio está
// el control de multitarea de iPadOS (los tres puntitos: Pantalla completa / Split View / Slide Over), que aparece cuando un dedo cae cerca. Ninguna página web
// puede apagar eso. Lo que sí sirve: abrir BandoMaps como APP (Compartir → «Agregar a pantalla de inicio»: sin barras de Safari, sin pantalla completa que se
// interrumpa), no pedir la pantalla completa del navegador en iOS, dejar libres los bordes del sistema y, para el aula, el «Acceso guiado» del iPad.

/** ¿iPhone o iPad (también el iPad que se presenta como Mac)? */
export function esIOS(nav = typeof navigator === "undefined" ? null : navigator) {
  if (!nav) return false;
  const ua = String(nav.userAgent || ""), plat = String(nav.platform || "");
  return /iPad|iPhone|iPod/.test(ua) || (plat === "MacIntel" && Number(nav.maxTouchPoints) > 1);
}

/** ¿Está abierta como app instalada (desde el ícono de la pantalla de inicio)? */
export function instalada(win = typeof window === "undefined" ? null : window) {
  if (!win) return false;
  try { if (win.navigator && win.navigator.standalone === true) return true; } catch (e) {}
  try { return !!(win.matchMedia && (win.matchMedia("(display-mode: standalone)").matches || win.matchMedia("(display-mode: fullscreen)").matches)); } catch (e) { return false; }
}

/** ¿Se ofrece la pantalla completa del navegador? En iOS no: allí se interrumpe sola; se ofrece instalar la app. */
export const ofrecerCompleta = (nav, win) => !esIOS(nav) && !instalada(win);

/** Los pasos que se le muestran a quien practica en un iPad (o un iPhone). */
export const PASOS_IPAD = [
  ["Abrí BandoMaps como app", "En Safari, tocá Compartir (el cuadrado con la flecha) → «Agregar a pantalla de inicio». Después entrá siempre desde ese ícono: no hay barras de Safari ni pantalla completa que se corte."],
  ["Apagá los gestos de multitarea", "Ajustes → Pantalla de inicio y multitarea (o «Multitarea y gestos») → desactivá «Gestos», y si está, «Stage Manager». Así, deslizar con varios dedos no te saca del ejercicio."],
  ["Para el aula: Acceso guiado", "Ajustes → Accesibilidad → Acceso guiado → activalo. En BandoMaps, tocá tres veces el botón de arriba (o el de inicio) y «Iniciar»: el iPad queda en la app, sin carteles ni salidas, hasta que lo termines con tu código."],
  ["Mientras tocás", "Dejá libres el borde de abajo (la barrita para salir) y el medio de arriba (los tres puntitos). BandoMaps pone sus botones en las esquinas, lejos de esas zonas."],
];
