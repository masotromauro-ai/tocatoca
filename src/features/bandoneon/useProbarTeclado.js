// calib-2 (14-dic-2026, Mauro: «la calibración del teclado del bandoneón tiene que mostrar en la pantalla las teclas para iluminar la tecla que estoy tocando y poder verificar
// si la tecla ilumina correctamente y corregir»): PROBAR el teclado con el micrófono. Se toca cualquier tecla del bandoneón; la pantalla ilumina la que cree que suena
// (con lo ya calibrado: afinacion.js `teclasQueSuenan` sobre el contexto ajustado). Si se ilumina otra, se toca EN LA PANTALLA la tecla que se está tocando y queda anotado
// que esa tecla, en ese fuelle, suena lo que se oyó (lo mismo que registra la calibración). Nada se guarda hasta «Guardar».
import { useCallback, useEffect, useRef, useState } from "react";
import { crearEscucha } from "../../shared/audio/escucha.js";
import { claveTecla } from "../../shared/bandoneon/afinacion.js";

export const VIGENTE_MS = 4000;   // lo último que se oyó vale para corregir durante este rato (se puede soltar la tecla y después tocar la pantalla)

/** `activo`: si se prueba; `cands`: las notas (midi) que se buscan; `inicial`: el registro que ya había. */
export function useProbarTeclado({ activo, cands, inicial }) {
  const [oyendo, setOyendo] = useState(null), [ultimo, setUltimo] = useState(null), [borrador, setBorrador] = useState({}), [hechas, setHechas] = useState([]), [error, setError] = useState("");
  const esc = useRef(null), viva = useRef({}); viva.current = { ultimo, borrador };
  useEffect(() => {
    if (!activo) { setOyendo(null); setUltimo(null); return; }
    setBorrador({ ...(inicial || {}) }); setHechas([]); setError("");
    let vivo = true;
    const alOir = (oidos) => { if (!vivo) return; const n = oidos[0] || null; setOyendo(n); if (n) setUltimo({ midi: n.midi, cents: Number.isFinite(n.cents) ? n.cents : 0, t: performance.now() }); };
    crearEscucha({ alOir, cands: [...cands], maxN: 1 })
      .then((e) => { if (!vivo) e.parar(); else esc.current = e; })
      .catch((e) => { if (vivo) setError("No se pudo usar el micrófono: " + ((e && e.message) || "no hay permiso")); });
    return () => { vivo = false; if (esc.current) { esc.current.parar(); esc.current = null; } };
  }, [activo]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (esc.current) esc.current.poner({ cands: [...cands], maxN: 1 }); }, [cands]);

  /** La persona dice «esta es la tecla que estoy tocando»: queda registrado lo último que se oyó. Devuelve lo anotado, o null si no se oyó nada hace poco. */
  const corregir = useCallback((id, fuelle) => {
    const { ultimo: u, borrador: b } = viva.current;
    if (!u || performance.now() - u.t > VIGENTE_MS) return null;
    const clave = claveTecla(id, fuelle), nuevo = { midi: u.midi, cents: Math.round(u.cents * 10) / 10 };
    setBorrador({ ...b, [clave]: nuevo }); setHechas((h) => [...h, { clave, id, fuelle, midi: u.midi, antes: b[clave] || null }]);
    return { id, midi: u.midi };
  }, []);
  const deshacer = useCallback(() => setHechas((h) => {
    if (!h.length) return h;
    const x = h[h.length - 1];
    setBorrador((b) => { const o = { ...b }; if (x.antes) o[x.clave] = x.antes; else delete o[x.clave]; return o; });
    return h.slice(0, -1);
  }), []);
  const reciente = !!ultimo && performance.now() - ultimo.t <= VIGENTE_MS;
  return { oyendo, ultimo: reciente ? ultimo : null, borrador, hechas, error, corregir, deshacer };
}
