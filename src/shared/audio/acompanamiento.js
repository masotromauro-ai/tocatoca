// shared/audio/acompanamiento.js (acomp-1, 8-dic-2026, Mauro: «que quede la canción como opción para el acompañamiento detrás cuando se pone el
// aprendizaje en tiempo real, corriendo las barritas sincronizadas con la canción… recortar la canción para que coincida con los tiempos de la partitura»).
//
// Una GRABACIÓN de una canción (vive sólo en la base: canciones/{id}/acompanamiento, reglas v15; es audio con derechos, nunca entra al repositorio)
// trae sus MARCAS: marcas[i] = el segundo del audio en que cae el tiempo `desde + i` de la partitura (negra = 1). La grabación ya está recortada y
// alineada; acá sólo se traduce de un reloj al otro. Con la grabación, el reloj de la cascada es el AUDIO (no performance.now()): las barras siguen a
// la música aunque el músico apure o frene, y la velocidad es playbackRate (con la altura conservada).
//
// Las cuentas (`aAudio`, `aTiempo`) son puras (banco pruebas/cancion.mjs); `crearReproductor` es lo único que toca un <audio>.

const ok = (ac) => !!ac && Array.isArray(ac.marcas) && ac.marcas.length >= 2 && Number.isFinite(ac.desde);

/** El segundo del audio en el tiempo `b` de la partitura (fuera de las marcas, se sigue con el pulso del borde). */
export function aAudio(ac, b) {
  if (!ok(ac)) return 0;
  const m = ac.marcas, x = b - ac.desde, n = m.length;
  const i = Math.max(0, Math.min(n - 2, Math.floor(x)));
  return m[i] + (x - i) * (m[i + 1] - m[i]);
}

/** El tiempo de la partitura en el segundo `s` del audio (la inversa de `aAudio`). */
export function aTiempo(ac, s) {
  if (!ok(ac)) return 0;
  const m = ac.marcas, n = m.length;
  let lo = 0, hi = n - 2;
  if (s <= m[0]) lo = 0; else if (s >= m[n - 1]) lo = n - 2;
  else { while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (m[mid] <= s) lo = mid; else hi = mid - 1; } }
  const span = m[lo + 1] - m[lo] || 1e-6;
  return ac.desde + lo + (s - m[lo]) / span;
}

/** ¿La grabación sirve para esta canción? (marcas sanas y crecientes). */
export function grabacionValida(ac) {
  return ok(ac) && ac.marcas.every((x, i) => Number.isFinite(x) && (i === 0 || x > ac.marcas[i - 1]));
}

// La URL del audio se arma una vez por canción y queda en memoria mientras la página esté abierta (nada se guarda en el aparato).
const urls = new Map();
export function urlDeAudio(id, base64, mime = "audio/mp4") {
  if (urls.has(id)) return urls.get(id);
  const bin = atob(base64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([u8], { type: mime }));
  urls.set(id, url);
  return url;
}
export const urlGuardada = (id) => urls.get(id) || null;

/** Un reproductor de la grabación `url` con las marcas `ac`. `tiempo(ahora)` dice por qué tiempo de la partitura va (con `ahora` de
 *  performance.now(): entre dos avisos del audio, que llegan cada tanto, se sigue con el reloj, sin ir nunca para atrás). */
export function crearReproductor(url, ac) {
  const a = typeof Audio === "function" ? new Audio(url) : null;
  if (a) { a.preload = "auto"; a.preservesPitch = true; a.mozPreservesPitch = true; a.webkitPreservesPitch = true; }
  let ct = -1, tPerf = 0, ultimo = -Infinity, esperando = false;
  const st = {
    audio: a,
    /** Arranca en el tiempo `b` de la partitura, a la velocidad `vel`. */
    empezar(b, vel) {
      if (!a) return;
      a.pause(); a.playbackRate = vel; ct = -1; ultimo = -Infinity; esperando = false;
      try { a.currentTime = Math.max(0, aAudio(ac, b)); } catch (e) {}
      const p = a.play(); if (p && p.catch) p.catch(() => {});
    },
    tiempo(ahora) {
      if (!a) return ac.desde;
      const c = a.currentTime;
      if (c !== ct) { ct = c; tPerf = ahora; }
      const s = a.paused ? c : c + (ahora - tPerf) / 1000 * a.playbackRate;
      const b = aTiempo(ac, s);
      ultimo = Math.max(ultimo, b);
      return ultimo;
    },
    /** En Espera: se para en la nota que hay que tocar y sigue cuando se tocó. */
    esperar() { if (a && !a.paused) { a.pause(); esperando = true; } },
    soltar() { if (a && esperando) { esperando = false; const p = a.play(); if (p && p.catch) p.catch(() => {}); } },
    pausar() { if (a) { a.pause(); esperando = false; } },
    seguir() { if (a) { const p = a.play(); if (p && p.catch) p.catch(() => {}); } },
    velocidad(v) { if (a) a.playbackRate = v; },
    parar() { if (a) { a.pause(); esperando = false; } },
    get esperando() { return esperando; },
  };
  return st;
}
