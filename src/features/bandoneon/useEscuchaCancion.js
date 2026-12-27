// escucha-1 (10-dic-2026, Mauro): «incorporar la escucha del bandoneón en tiempo real… que haga el mismo trabajo que actualmente hace tocar la tecla, pero en lugar de reproducir
// el sonido, solamente va a escuchar y esperar que la persona ejecute el sonido que se está planteando». Convierte lo que oye el micrófono (shared/audio/escucha.js) en TOQUES
// de la canción: cada nota NUEVA que se oye vale como tocar el botón que la produce, y se juzga con el mismo `toque` que la pantalla táctil (Espera y Ritmo, mismos reportes).
// Reglas: una nota cuenta cuando EMPIEZA a oírse (para repetir la misma hay que soltarla); vale la nota de la partitura, la que sonó al calibrar (afinacion.js) y sus octavas;
// otra nota es un error. escucha-2 (10-dic-2026, Mauro: «disminuir el delay de la captación del micrófono… darle más fluidez»): la nota que se ESPERA se acepta por el
// camino rápido del worklet (~60 ms medidos con las muestras reales, antes ~0,4 s); los errores siguen saliendo del cuadro largo, que no confunde notas vecinas.
// En Ritmo se descuenta lo que tardó cada camino (LATENCIA_RAPIDA_MS o LATENCIA_MS) más la entrada del micrófono de este aparato, si se midió (latencia-1: `microMs`).
import { useEffect, useMemo, useRef, useState } from "react";
import { crearEscucha } from "../../shared/audio/escucha.js";
import { aceptadas, vale } from "../../shared/bandoneon/afinacion.js";
import { contexto } from "../../shared/bandoneon/guiada.js";

export const LATENCIA_MS = 390;          // el cuadro largo: ventana de 16384 + 3 de 5 cuadros (mediana medida en pruebas/escucha.mjs)
export const LATENCIA_RAPIDA_MS = 65;    // el cuadro corto: 4096 muestras + 2 cuadros seguidos (ídem)
const YA_TOMADA_MS = 700;                // lo que el cuadro largo tarda en enterarse de una nota que el rápido ya aceptó: en ese rato no la vuelve a contar

/** Las notas (midi) que se buscan: todas las de la canción, lo que se calibró y sus octavas; así también se ve cuando suena otra de la misma zona. */
export function candidatas(prep, reg) {
  const s = new Set();
  if (!prep) return s;
  const ms = prep.notas.map((n) => n.midi), lo = Math.min(...ms) - 3, hi = Math.max(...ms) + 3;
  for (let m = lo; m <= hi; m++) s.add(m);
  for (const n of prep.notas) for (const a of aceptadas(reg, n.id, n.fuelle, n.midi)) { s.add(a); s.add(a - 12); s.add(a + 12); }
  return s;
}

/** `g`: lo que devuelve useCancion. `activo`: si se está escuchando. Devuelve {oyendo: [{midi, cents}], error, lista, ultimo}. */
export function useEscuchaCancion({ activo, g }) {
  const [est, setEst] = useState({ oyendo: [], error: "", lista: false, ultimo: null });
  const viva = useRef({}); viva.current = { prep: g.prep, lit: g.lit, toque: g.toque, reg: g.afin.reg, fase: g.fase, modo: g.prefs.modo, micro: g.prefs.microMs || 0, mano: g.prep ? g.prep.mano : "R", datos: g.datos };
  const previo = useRef(new Set()), previoR = useRef(new Set()), tomadas = useRef(new Map()), esc = useRef(null);
  const cands = useMemo(() => candidatas(g.prep, g.afin.reg), [g.prep, g.afin.reg]);
  const idPorMidi = useMemo(() => {
    const m = new Map(); if (!g.prep) return m;
    for (const f of ["abre", "cierra"]) { const c = contexto(g.datos.left, g.datos.right, f); for (const h of g.prep.practica === "dos" ? ["R", "L"] : [g.prep.mano]) for (const [mi, ids] of c.porMidi[h]) if (!m.has(mi)) m.set(mi, ids[0]); }
    return m;
  }, [g.prep, g.datos]);
  const idRef = useRef(idPorMidi); idRef.current = idPorMidi;

  useEffect(() => {
    if (!activo) { setEst({ oyendo: [], error: "", lista: false, ultimo: null }); return; }
    let vivo = true;
    const tomada = (m) => { const t = performance.now(); return [m, m - 12, m + 12].some((x) => tomadas.current.has(x) && t - tomadas.current.get(x) < YA_TOMADA_MS); };
    const alOirRapido = (conf) => {   // sólo ACEPTA: si una nota que recién empieza es la que se espera, vale como el toque
      const nuevos = conf.filter((m) => !previoR.current.has(m)); previoR.current = new Set(conf);
      const v = viva.current; if (v.fase !== "va" || v.modo === "ver" || !v.prep) return;
      for (const m of nuevos) {
        const hit = v.lit.find((n) => vale(aceptadas(v.reg, n.id, n.fuelle, n.midi), m));
        if (!hit) continue;
        tomadas.current.set(m, performance.now());
        const r = v.toque(hit.id, undefined, LATENCIA_RAPIDA_MS + v.micro);
        if (r) setEst((s) => ({ ...s, ultimo: { midi: m, res: r, id: hit.id, rapida: true } }));
      }
    };
    const alOir = (oidos) => {
      const set = new Set(oidos.map((o) => o.midi)), nuevos = oidos.filter((o) => !previo.current.has(o.midi)); previo.current = set;
      setEst((s) => { const k = oidos.map((o) => o.midi).join(); return s.oyendo.map((o) => o.midi).join() === k ? s : { ...s, oyendo: oidos }; });
      const v = viva.current; if (v.fase !== "va" || v.modo === "ver" || !v.prep) return;
      for (const o of nuevos) {
        if (tomada(o.midi)) continue;   // ya la aceptó el camino rápido
        const hit = v.lit.find((n) => vale(aceptadas(v.reg, n.id, n.fuelle, n.midi), o.midi));
        const id = hit ? hit.id : (idRef.current.get(o.midi) || idRef.current.get(o.midi - 12) || idRef.current.get(o.midi + 12) || "escucha-" + o.midi);
        const r = v.toque(id, undefined, LATENCIA_MS + v.micro);
        if (r) setEst((s) => ({ ...s, ultimo: { midi: o.midi, res: r, id } }));
      }
    };
    crearEscucha({ alOir, alOirRapido, cands: [...cands], maxN: g.prep && g.prep.eventos ? 5 : 2 })
      .then((e) => { if (!vivo) { e.parar(); return; } esc.current = e; setEst((s) => ({ ...s, lista: true, error: "" })); })
      .catch((e) => { if (vivo) setEst({ oyendo: [], error: "No se pudo usar el micrófono: " + ((e && e.message) || "no hay permiso"), lista: false, ultimo: null }); });
    return () => { vivo = false; previo.current = new Set(); previoR.current = new Set(); tomadas.current = new Map(); if (esc.current) { esc.current.parar(); esc.current = null; } };
  }, [activo]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (esc.current) esc.current.poner({ cands: [...cands], maxN: g.prep && g.prep.eventos ? 5 : 2 }); }, [cands]);
  return est;
}
