// useAcompanamiento (acomp-1, 8-dic-2026) — ¿esta canción de la base tiene GRABACIÓN para tocar encima? (🎧 Con la grabación; reglas v15).
// Una lectura (`meta`) la primera vez que se abre cada canción de la base; el audio (dos o tres lecturas más) sólo cuando se pide oírlo, y queda en
// memoria mientras la página esté abierta. Las canciones del sitio no tienen grabación. Las cuentas y el reproductor: shared/audio/acompanamiento.js.
import { useState, useEffect, useCallback } from "react";
import { grabacionValida, urlDeAudio, urlGuardada } from "../audio/acompanamiento.js";

const metas = new Map();   // dbId → meta | null (lo ya preguntado)

/** `dbId`: el id de la canción en la base (`cancion.dbId`), o vacío. Devuelve { hay, meta, url, estado: "" | "cargando" | "error", cargar() }. */
export function useAcompanamiento(dbId) {
  const api = typeof window !== "undefined" && window.__CONT ? window.__CONT.api : null;
  const [meta, setMeta] = useState(() => (dbId && metas.get(dbId)) || null);
  const [url, setUrl] = useState(() => (dbId ? urlGuardada(dbId) : null));
  const [estado, setEstado] = useState("");
  useEffect(() => {
    let vivo = true;
    setMeta((dbId && metas.get(dbId)) || null); setUrl(dbId ? urlGuardada(dbId) : null); setEstado("");
    if (!dbId || !api || typeof api.acompanamiento !== "function" || metas.has(dbId)) return undefined;
    api.acompanamiento(dbId).then((m) => {
      if (m === undefined) return;   // no se pudo preguntar: no se anota «sin grabación»; se vuelve a probar la próxima vez que se abra
      const bueno = m && grabacionValida(m) ? m : null;
      metas.set(dbId, bueno);
      if (vivo) setMeta(bueno);
    }, () => {});
    return () => { vivo = false; };
  }, [dbId, api]);
  const cargar = useCallback(async () => {
    if (!meta || !dbId || !api) return null;
    const ya = urlGuardada(dbId); if (ya) { setUrl(ya); return ya; }
    setEstado("cargando");
    try {
      const u = urlDeAudio(dbId, await api.audioAcompanamiento(dbId, meta), meta.mime);
      setUrl(u); setEstado(""); return u;
    } catch (e) { setEstado("error"); return null; }
  }, [meta, dbId, api]);
  return { hay: !!meta, meta, url, estado, cargar };
}
