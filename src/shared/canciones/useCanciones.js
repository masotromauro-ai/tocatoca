// useCanciones-1 (7-dic-2026) — la lista de canciones que ve cada persona: las del sitio (código) + las publicadas por el administrador + las propias de un alumno.
// Lee de la base una vez al abrir (dos consultas: las publicadas y las suyas; el administrador, todas). Las que vienen con notas inválidas no se ofrecen.
// El acceso a la base lo deja Puerta.jsx en `window.__CONT.api` (public/cuenta/contenido-datos.js); sin él, quedan las del sitio.
import { useState, useEffect, useCallback, useMemo } from "react";
import { aCancion, juntar } from "./lista.js";

export function useCanciones() {
  const api = typeof window !== "undefined" && window.__CONT ? window.__CONT.api : null;
  const [base, setBase] = useState([]), [cargando, setCargando] = useState(!!api), [error, setError] = useState("");
  const recargar = useCallback(async () => {
    if (!api) { setCargando(false); return; }
    setCargando(true); setError("");
    try { setBase(await api.canciones()); } catch (e) { setError("No se pudieron traer las canciones de la base."); }
    setCargando(false);
  }, [api]);
  useEffect(() => { recargar(); }, [recargar]);
  const yoId = api ? api.yo.id : "";
  const canciones = useMemo(() => juntar(base, yoId, !!api && api.yo.rol === "admin"), [base, yoId, api]);
  /** Todas las de la base, sin filtrar por válidas (para que el administrador vea y arregle una rota). */
  const deBase = useMemo(() => base.map(aCancion), [base]);
  return { api, canciones, deBase, cargando, error, recargar, esAdmin: !!api && api.yo.rol === "admin", yoId };
}
