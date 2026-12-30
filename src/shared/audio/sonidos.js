// @motor — sonidos-1 (30-dic-2026, Mariano: «está bueno pero no borraría la que ya está, sino poner para elegir»; Mauro: «Ok usalos»): con qué bandoneón suena la app.
// «clasico» son las muestras de siempre (public/muestras/). «grave» es de otra persona, que dio su permiso: NO está en el repositorio, vive sólo en la base
// (codigo/bandoneon-2, reglas v24: lo recibe quien está en la lista) y Firestore lo deja guardado en el aparato. Si falta o no baja, sigue sonando el clásico.
// Cupo: una lectura al abrir la app; con el grave elegido, unas 3 más la primera vez (~1,3 MB) y ninguna después, salvo que cambie la versión.
import { CLAVES } from "../claves.js";
import { getCtx, ponerAparte, usarAparte } from "./audio.js";

export const DOC = "bandoneon-2";
export const SONIDOS = [["clasico", "Clásico AA"], ["grave", "Más grave"]];
const NIVEL = 1.414;   // las grabaciones nuevas están 3 dB más bajas que las de siempre

let _v = null, _base = null, _carga = null, _listas = false, _vez = 0;
let _estado = { hay: false, elegido: "clasico", va: "listo" };   // va: "listo" | "bajando" | "falla"
const _oyentes = new Set();
const poner = (x) => { _estado = { ..._estado, ...x }; usarAparte(_estado.elegido === "grave" && _listas); _oyentes.forEach((f) => f()); };
export const estado = () => _estado;
export const escuchar = (f) => { _oyentes.add(f); return () => _oyentes.delete(f); };
const leerElegido = () => { try { return localStorage.getItem(CLAVES.sonido) === "grave" ? "grave" : "clasico"; } catch (e) { return "clasico"; } };

/** Cada nota lista para el motor: su audio (a la altura del volumen de siempre) y el tramo que se repite. */
export async function armar(ctx, indice, partes) {
  const banco = new Map();
  await Promise.all(indice.notas.map(async (n) => {
    const b64 = partes[n.d] && partes[n.d][n.m]; if (!b64) throw new Error("falta " + n.m);
    const buf = await ctx.decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= NIVEL; }
    banco.set(n.m, { buf, loopStart: n.desde, loopEnd: n.hasta, pc: n.m % 12, rate: 1 });
  }));
  return banco;
}

function bajar() {
  if (_listas || _carga || !_base) return;
  const vez = _vez; poner({ va: "bajando" });
  _carga = (async () => {
    try {
      const ctx = getCtx(); if (!ctx) throw new Error("ctx");
      const indice = JSON.parse(await _base.parte(_v)), partes = {};
      await Promise.all(indice.partes.map(async (id) => { partes[id] = JSON.parse(await _base.parte(id)); }));
      const banco = await armar(ctx, indice, partes); if (vez !== _vez) return;
      ponerAparte(banco); _listas = true; _carga = null; poner({ va: "listo" });
    } catch (e) { if (vez === _vez) { _carga = null; poner({ va: "falla" }); } }
  })();
}
export function elegir(id) {
  try { localStorage.setItem(CLAVES.sonido, id); } catch (e) {}
  poner({ elegido: id, va: _estado.va === "bajando" ? "bajando" : "listo" }); if (id === "grave") bajar();
}
/** Al entrar con una cuenta. `base`: { version() → texto o null si no lo tiene; parte(id) → el texto de una parte }. Devuelve cómo soltarlo (al salir). */
export function conectar(base) {
  const vez = ++_vez; _base = base;
  base.version().then((v) => { if (vez !== _vez || !v) return; _v = v; poner({ hay: true, elegido: leerElegido() }); if (_estado.elegido === "grave") bajar(); }).catch(() => {});
  return () => { if (vez !== _vez) return; _vez++; _base = null; _v = null; _carga = null; _listas = false; ponerAparte(null); poner({ hay: false, elegido: "clasico", va: "listo" }); };
}
/** La base de verdad. Una parte no cambia nunca (su nombre lleva la huella): primero la copia del aparato. */
export const desdeFirestore = ({ F, db }) => ({
  version: async () => { const d = await F.getDoc(F.doc(db, "codigo", DOC)); return d.exists() ? d.data().v : null; },
  parte: async (id) => {
    const r = F.doc(db, "codigo", DOC, "partes", id); let d = null;
    try { d = await F.getDocFromCache(r); } catch (e) { /* todavía no está en el aparato */ }
    if (!d || !d.exists()) d = await F.getDoc(r);
    if (!d.exists()) throw new Error("falta " + id);
    return d.data().js;
  },
});
