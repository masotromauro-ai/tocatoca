// chat-1 (22-dic-2026): los ganchos del chat. El acceso a la base lo deja Puerta.jsx en `window.__MSG` ({ M, api, alumno }): M = public/cuenta/mensajes.js (cuentas puras),
// api = public/cuenta/mensajes-datos.js (la base), alumno = {id, nombre, docente} si quien mira es un alumno. Sin cuenta o sin red, no hay `__MSG` y la pantalla lo dice.
import { useCallback, useEffect, useState } from "react";

export function useMsg() {
  const [v, setV] = useState(() => window.__MSG || null);
  useEffect(() => { const f = () => setV(window.__MSG || null); f(); window.addEventListener("bm-msg", f); return () => window.removeEventListener("bm-msg", f); }, []);
  return v;
}

/** ¿Le llegó algo sin leer a este alumno? Una sola escucha de su resumen (una lectura por cambio). Sólo si `activo`. */
export function useSinLeer(activo) {
  const msg = useMsg(), [n, setN] = useState(false);
  useEffect(() => {
    if (!activo || !msg || msg.api.yo.rol !== "alumno") { setN(false); return undefined; }
    return msg.api.escucharChat(msg.api.yo.id, (c) => setN(msg.M.sinLeer(c, msg.api.yo.id, true)), () => {});
  }, [activo, msg]);
  return n;
}

/** Las conversaciones del equipo (administrador y profesor), en vivo: `lista` (la más reciente primero, cada una con `sin`: sin leer), `propio` (la del profesor con la
 *  administración: chats/{su uid}, que las reglas v20 ya le dan) y cuántas hay sin leer. UNA escucha para toda la app: la usan la navegación, «Mensajes» y cada persona. */
export function useChats(activo) {
  const msg = useMsg(), [v, setV] = useState({ lista: null, propio: null, error: "" });
  const vale = !!(activo && msg && msg.api.yo.rol !== "alumno"), id = vale ? msg.api.yo.id : "";
  useEffect(() => {
    if (!vale) { setV({ lista: activo ? null : [], propio: null, error: "" }); return undefined; }
    const con = (c) => c && { ...c, sin: msg.M.sinLeer(c, id, c.alumno === id) };
    const d1 = msg.api.escucharLista((l) => setV((x) => ({ ...x, lista: l.map(con) })), () => setV((x) => ({ ...x, lista: [], error: "No se pudieron leer las conversaciones." })));
    const d2 = msg.api.yo.rol === "docente" ? msg.api.escucharChat(id, (c) => setV((x) => ({ ...x, propio: con(c) })), () => {}) : null;
    return () => { d1(); if (d2) d2(); };
  }, [vale, activo, msg, id]);
  return { ...v, sinLeer: (v.lista || []).filter((c) => c.sin).length + (v.propio && v.propio.sin ? 1 : 0) };
}

const ERROR = { "permission-denied": "No tenés permiso para escribir acá. Avisale al administrador.", vacio: "Escribí algo para mandar." };

/** Una conversación: sus mensajes (los últimos 50, en vivo), su resumen, y cómo mandar uno. `previa` (la vista previa del administrador): no escucha ni manda nada. */
export function useHilo(msg, alumno, previa = false) {
  const [mensajes, setMensajes] = useState(null), [chat, setChat] = useState(undefined), [error, setError] = useState("");
  const api = msg && msg.api, id = alumno && alumno.id;
  useEffect(() => {
    setError("");
    if (!api || !id || previa) { setMensajes(previa ? [] : null); setChat(previa ? null : undefined); return undefined; }
    setMensajes(null); setChat(undefined);
    const d1 = api.escuchar(id, setMensajes, () => { setError("No se pudieron leer los mensajes."); setMensajes([]); });
    const d2 = api.escucharChat(id, setChat, () => setChat(null));
    return () => { d1(); d2(); };
  }, [api, id, previa]);
  // lo que se ve queda leído de este lado (sólo con la pantalla a la vista)
  useEffect(() => {
    if (!api || previa || !chat || !msg.M.sinLeer(chat, api.yo.id, id === api.yo.id)) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    api.marcarLeido(chat).catch(() => {});
  }, [api, msg, chat, previa, mensajes, id]);
  const enviar = useCallback(async (texto, adjunto) => {
    if (previa || !api || !alumno) return false;
    setError("");
    try { await api.enviar(alumno, texto, chat || null, adjunto); return true; }
    catch (e) { setError(ERROR[e && e.code] || (e && e.code === "adjunto" ? e.message : "No se pudo mandar. Revisá la conexión y probá de nuevo.")); return false; }
  }, [api, alumno, chat, previa]);
  return { mensajes, chat, error, enviar };
}
