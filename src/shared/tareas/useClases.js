// useClases-1 (23-dic-2026) — las clases y sus tareas, leídas de la base (public/cuenta/clases-datos.js; Puerta.jsx deja el acceso en `window.__CLA`).
// Las usan «Mis tareas», «Clases y tareas» y la Práctica guiada (cada clase es una serie). Una lectura por clase al abrir; quedan 5 minutos en memoria.
import { useCallback, useEffect, useState } from "react";

const VALE = 5 * 60000;
let mem = null;   // { de, en, clases }
export const apiClases = () => (typeof window !== "undefined" && window.__CLA ? window.__CLA.api : null);

/** `alumno`: undefined = lo de quien mira (el alumno, lo suyo; el equipo, lo que maneja); un uid = lo de ese alumno («Ver como»); "" = ninguna.
 *  `fresco`: lee siempre (al abrir «Mis tareas» se tiene que ver lo último). Devuelve { clases (undefined mientras carga), error, poner, recargar }. */
export function useClases(alumno, fresco = false) {
  const api = apiClases();
  const de = !api ? "" : alumno !== undefined ? "a:" + alumno : api.equipo ? "e:" + api.yo.id : "a:" + api.yo.id;
  const [est, setEst] = useState(() => (mem && mem.de === de ? { clases: mem.clases, error: false } : { clases: undefined, error: false }));
  const poner = useCallback((clases, recordar = true) => { if (recordar) mem = { de, en: Date.now(), clases }; setEst({ clases, error: false }); }, [de]);
  const recargar = useCallback(async () => {
    if (!api) { setEst({ clases: [], error: true }); return; }
    try { poner(de.startsWith("e:") ? await api.delEquipo() : await api.deAlumno(de.slice(2))); }
    catch (e) { setEst((x) => ({ clases: x.clases || [], error: true })); }
  }, [api, de, poner]);
  useEffect(() => { if (fresco || !mem || mem.de !== de || Date.now() - mem.en > VALE) recargar(); }, [recargar, de, fresco]);
  return { ...est, api, poner, recargar };
}
