// afinacion-1 (10-dic-2026): la calibración del bandoneón. La pantalla marca una tecla (y la dirección del fuelle) y la persona la toca en su bandoneón; si lo que suena ES esa nota,
// se anota (con cuántos centésimos se aparta) y ESPERA a que la persona confirme («Siguiente», calib-3, Mauro 14-dic: no le daba tiempo de tocar la tecla cerrando); si suena OTRA, se le pregunta qué hacer (registrar que su bandoneón suena así, probar de nuevo, saltearla).
// Al final dice si el instrumento está afinado y, si no, ofrece las dos maneras de seguir (ajustar las canciones o ignorar la desafinación). Lógica de las cuentas: shared/bandoneon/afinacion.js.
import { aAbsolutos, leerRef } from "../../shared/audio/referencia.js";   // afinacion-2: lo registrado va contra 440, no contra el La de hoy
import { useCallback, useEffect, useRef, useState } from "react";
import { crearEscucha } from "../../shared/audio/escucha.js";
import { juzgar, resumen } from "../../shared/bandoneon/afinacion.js";

const SOSTENIDA_MS = 1200;   // cuánto tiene que sonar una OTRA nota para preguntar

// calib-5 (14-dic-2026, Mauro: su tecla de Do2 cerrando suena un Si3): si lo que suena es sostenido y no está entre las notas de al lado, se prueba con todo el rango del bandoneón
export const TODAS = Array.from({ length: 73 }, (_, i) => 28 + i);
const cercanas = (m) => { const s = []; for (let d = -4; d <= 4; d++) s.push(m + d); for (const o of [-12, 12]) for (let d = -2; d <= 2; d++) s.push(m + o + d); return s; };

/** `objetivos`: [{id, fuelle, midi, mano, clave}] o null (no se calibra). `inicial`: el registro que ya había. Devuelve el estado para dibujar y las acciones. */
export function useCalibracion({ objetivos, inicial }) {
  const [i, setI] = useState(0), [fase, setFase] = useState("espera"), [visto, setVisto] = useState(null), [oyendo, setOyendo] = useState(null);
  const [borrador, setBorrador] = useState({}), [error, setError] = useState("");
  const activo = !!objetivos && objetivos.length > 0, obj = activo && i < objetivos.length ? objetivos[i] : null;
  const viva = useRef({}); viva.current = { obj, fase, i, objetivos };
  const esc = useRef(null), otraDesde = useRef({ midi: null, t: 0 });

  useEffect(() => { setI(0); setFase("espera"); setVisto(null); setBorrador({ ...(inicial || {}) }); setError(""); }, [objetivos]);   // eslint-disable-line react-hooks/exhaustive-deps
  const avanzar = useCallback(() => {
    const n = viva.current.i + 1; setVisto(null); otraDesde.current = { midi: null, t: 0 };
    if (n >= viva.current.objetivos.length) { setFase("fin"); setI(viva.current.objetivos.length); } else { setI(n); setFase("espera"); }
  }, []);
  const guardar = useCallback((clave, v) => setBorrador((b) => ({ ...b, [clave]: v })), []);

  useEffect(() => {
    if (!activo || fase === "fin") return;
    let vivo = true;
    const alOir = (oidos) => {
      setOyendo(oidos[0] || null);   // calib-2: siempre, para iluminar en la pantalla la tecla que suena
      const v = viva.current; if (!v.obj || v.fase !== "espera") return;
      const j = juzgar(v.obj.midi, oidos);
      if (j.estado === "ok") {
        guardar(v.obj.clave, { midi: v.obj.midi, cents: aAbsolutos(j.cents, leerRef()) }); setVisto({ midi: v.obj.midi, cents: j.cents }); setFase("bien");
      } else if (j.estado === "otra") {
        const o = otraDesde.current, ahora = performance.now();
        if (o.midi !== j.midi) otraDesde.current = { midi: j.midi, t: ahora };
        else if (ahora - o.t > SOSTENIDA_MS) { setVisto({ midi: j.midi, cents: j.cents }); setFase("otra"); }
      } else otraDesde.current = { midi: null, t: 0 };
    };
    crearEscucha({ alOir, cands: obj ? cercanas(obj.midi) : [], maxN: 1, esperada: obj ? obj.midi : null, amplias: TODAS })
      .then((e) => { if (!vivo) e.parar(); else esc.current = e; }).catch((e) => { if (vivo) setError("No se pudo usar el micrófono: " + ((e && e.message) || "no hay permiso")); });
    return () => { vivo = false; if (esc.current) { esc.current.parar(); esc.current = null; } };
  }, [activo, fase === "fin", avanzar, guardar]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (esc.current && obj) esc.current.poner({ cands: cercanas(obj.midi), maxN: 1, esperada: obj.midi }); }, [obj]);

  const registrarAsi = useCallback(() => { const v = viva.current; if (v.obj && visto) { guardar(v.obj.clave, { midi: visto.midi, cents: aAbsolutos(visto.cents || 0, leerRef()) }); avanzar(); } }, [visto, avanzar, guardar]);
  const reintentar = useCallback(() => { setVisto(null); otraDesde.current = { midi: null, t: 0 }; setFase("espera"); }, []);
  const saltear = useCallback(() => avanzar(), [avanzar]);
  const seguir = useCallback(() => { if (viva.current.fase === "bien") avanzar(); }, [avanzar]);   // calib-3: la persona confirma el «✓» y recién ahí pasa a la tecla siguiente
  const retroceder = useCallback(() => { setI((x) => Math.max(0, x - 1)); setFase("espera"); setVisto(null); }, []);
  const r = fase === "fin" && objetivos ? resumen(borrador, objetivos) : null;
  return { activo, i, total: objetivos ? objetivos.length : 0, obj, fase, visto, oyendo, borrador, error, resumen: r, registrarAsi, reintentar, saltear, seguir, retroceder };
}
