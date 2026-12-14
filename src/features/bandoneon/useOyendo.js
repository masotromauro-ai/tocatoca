// calib-6 (14-dic-2026, Mauro: «una ventana que permita identificar en la pantalla la tecla que se está tocando en tiempo real»): lo que el micrófono oye AHORA, sin esperar nada.
// Reemplaza a «Probar el teclado» (useProbarTeclado, calib-2). Con `amplias` también oye una nota muy fuera de lo esperado (un bandoneón desafinado: calib-5).
import { useEffect, useRef, useState } from "react";
import { crearEscucha } from "../../shared/audio/escucha.js";
import { TODAS } from "./useCalibracion.js";

/** `activo`: si se escucha; `cands`: las notas (midi) que se buscan. → {oyendo: {midi, cents}|null, error}. */
export function useOyendo({ activo, cands }) {
  const [oyendo, setOyendo] = useState(null), [error, setError] = useState("");
  const esc = useRef(null);
  useEffect(() => {
    if (!activo) { setOyendo(null); return; }
    setError("");
    let vivo = true;
    crearEscucha({ alOir: (oidos) => { if (vivo) setOyendo(oidos[0] || null); }, cands: [...cands], maxN: 1, amplias: TODAS })
      .then((e) => { if (!vivo) e.parar(); else esc.current = e; })
      .catch((e) => { if (vivo) setError("No se pudo usar el micrófono: " + ((e && e.message) || "no hay permiso")); });
    return () => { vivo = false; if (esc.current) { esc.current.parar(); esc.current = null; } };
  }, [activo]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (esc.current) esc.current.poner({ cands: [...cands], maxN: 1 }); }, [cands]);
  return { oyendo, error };
}
