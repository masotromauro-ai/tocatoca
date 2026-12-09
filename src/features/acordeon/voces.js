// voces.js (acordeon-7, 9-dic-2026, Mauro: «mantener el sonido de la tecla todo el tiempo que esté presionada») — las teclas de la mano derecha que suenan AHORA.
// Una tecla suena desde que el dedo baja hasta que sube (`abrir` / `cerrar`); antes cada toque era un sonido de largo fijo (0,5 s) y en Ritmo se cortaba
// aunque la tecla siguiera apoyada. Lógica mínima: el sonido en sí es `tonoSostenido` de shared/audio/audio.js.
import { tonoSostenido, playTone } from "../../shared/audio/audio.js";
import { ingles, bajos } from "../../shared/acordeon/acordeon.js";

export function crearVoces() {
  const v = new Map();   // midi → { soltar }
  const cerrar = (midi) => { const h = v.get(midi); if (h) { v.delete(midi); h.soltar(); } };
  return {
    abrir(midi) { cerrar(midi); const h = tonoSostenido(ingles(midi % 12), Math.floor(midi / 12) - 1); if (h) v.set(midi, h); },
    cerrar,
    cerrarTodas() { [...v.keys()].forEach(cerrar); },
    suenan() { return v.size; },
  };
}

/** Un botón de la mano izquierda que se toca con el dedo (suena breve): el bajo, o el acorde de la fila. */
export function sonarBajo(id, modelo) {
  const b = bajos(modelo).botones.find((x) => x.id === id); if (!b) return;
  if (b.fila === "bajo") playTone(ingles(b.raiz), 2, 0.7); else b.pcs.forEach((pc, i) => setTimeout(() => playTone(ingles(pc), 3, 0.6), i * 12));
}
