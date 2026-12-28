// useCuestan-1 (28-dic-2026, Mauro: «guardá los compases que costaron para que los vea el profesor»): qué compases le cuestan a quien practica, canción por canción.
// Vive en la cuenta: progreso/{uid}.cuestan (por window.__PROG de Puerta.jsx; sin regla nueva). Lo escribe la app al terminar una vuelta en Ritmo y cuando un tramo ya sale; lo lee quien practica
// (para retomarlo otro día) y quien lo acompaña (features/estadisticas/CancionesAlumno.jsx). Probando sin cuenta o en «Ver como» queda sólo en memoria. La cuenta: shared/bandoneon/compases.js.
import { useCallback, useEffect, useRef, useState } from "react";
import { actualizarCosto } from "../../shared/bandoneon/compases.js";

const cuenta = () => (window.__CAL_PREVIA ? null : window.__PROG || null);
export function useCuestan() {
  const [todo, setTodo] = useState({}), ref = useRef(todo);
  const poner = useCallback((t) => { ref.current = t; setTodo(t); }, []);
  useEffect(() => {
    const P = cuenta(); if (!P) return undefined;
    let vivo = true;
    P.leer().then((d) => { if (vivo) poner({ ...((d && d.cuestan) || {}), ...ref.current }); }).catch(() => {});
    return () => { vivo = false; };
  }, [poner]);
  const anotar = useCallback((id, vuelta) => {
    const n = actualizarCosto(ref.current[id], { ...vuelta, en: Date.now() });
    poner({ ...ref.current, [id]: n });
    const P = cuenta(); if (P) P.guardar({ cuestan: { [id]: n } }).catch(() => {});
  }, [poner]);
  return { cuestan: todo, anotar };
}
