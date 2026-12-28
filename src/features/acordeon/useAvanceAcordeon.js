// useAvanceAcordeon.js (acordeon-6: también el modo y la velocidad de la cascada · acordeon-2, 8-dic-2026) — el avance del acordeón: se guarda en la CUENTA (progreso/{uid}.acordeon, por `window.__PROG` de Puerta.jsx),
// así lo ve quien acompaña (Estadísticas) y no se pierde al cambiar de aparato. En el teléfono queda sólo una copia por si no hay conexión.
// Los minutos de cada día salen de lo que ya mide la app (progreso/{uid}/dias, `min.acordeon`): se leen al abrir y cada 2 minutos.
// En «Ver como» (vista previa) no se guarda nada. La cuenta: shared/acordeon/acordeon.js.
import { useCallback, useEffect, useRef, useState } from "react";
import { CLAVES } from "../../shared/claves.js";
import { sufijo } from "../../shared/integrante.js";
import { normalizar, juntar, minutosPorDia } from "../../shared/acordeon/acordeon.js";

const leerLocal = () => { try { return JSON.parse(localStorage.getItem(CLAVES.acordeon + sufijo()) || "{}") || {}; } catch (e) { return {}; } };
const guardarLocal = (o) => { try { localStorage.setItem(CLAVES.acordeon + sufijo(), JSON.stringify(o)); } catch (e) { /* sin almacenamiento: sigue igual */ } };
export const hoyLocal = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
const haceDias = (n) => { const t = new Date(); t.setDate(t.getDate() - n); return hoyLocal(t); };

/** prefs: lo del aparato (modelo, nombres, modo). av: el avance (meta, hechos, canción). dias: minutos de los últimos 7 días. */
export function useAvanceAcordeon(previa = false) {
  const [prefs, setPrefsSt] = useState(() => { const l = leerLocal(); return { modelo: l.modelo, nombres: l.nombres !== false, modo: l.modo || "ejercicios", cmodo: l.cmodo || "espera", vel: Number.isFinite(l.vel) ? l.vel : 0.7 }; });   // cmodo y vel: la cascada (acordeon-6)
  const [av, setAv] = useState(() => normalizar(leerLocal()));
  const [docs, setDocs] = useState([]);
  const [enCuenta, setEnCuenta] = useState(false);
  const avRef = useRef(av); avRef.current = av;
  const prefsRef = useRef(prefs); prefsRef.current = prefs;
  const local = (p, a) => guardarLocal({ ...p, ...a });

  useEffect(() => {   // lo de la cuenta, juntado con lo que había quedado en el teléfono
    const P = window.__PROG; if (!P) return;
    let vivo = true;
    P.leer().then((d) => {
      if (!vivo) return;
      const n = juntar(d && d.acordeon, avRef.current); setAv(n); local(prefsRef.current, n); setEnCuenta(true);
      if (!previa && JSON.stringify(normalizar(d && d.acordeon)) !== JSON.stringify(n)) P.guardar({ acordeon: { ...n, en: Date.now() } }).catch(() => {});
    }).catch(() => {});
    return () => { vivo = false; };
  }, [previa]);

  useEffect(() => {   // los minutos de la semana
    const P = window.__PROG; if (!P) return;
    let vivo = true;
    const traer = () => P.dias(haceDias(7)).then((d) => { if (vivo) setDocs(d); }).catch(() => {});
    traer(); const t = setInterval(traer, 2 * 60 * 1000);
    return () => { vivo = false; clearInterval(t); };
  }, []);

  const setPref = useCallback((k, v) => setPrefsSt((p) => { const n = { ...p, [k]: v }; local(n, avRef.current); return n; }), []);
  const cambiar = useCallback((f) => {
    const n = normalizar(f(avRef.current)); setAv(n); local(prefsRef.current, n);
    const P = window.__PROG; if (P && !previa) P.guardar({ acordeon: { ...n, en: Date.now() } }).catch(() => {});
  }, [previa]);
  return { prefs, setPref, av, cambiar, enCuenta, dias: minutosPorDia(docs, hoyLocal(), av.meta, 7) };
}
