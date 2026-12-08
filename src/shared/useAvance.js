// useAvance-2 (8-dic-2026: cada fila lleva también sus `docs`, para el Acordeón) · useAvance-1 (7-dic-2026) — carga el avance (los días de práctica) de los alumnos que `yo` puede ver y los resume. Etapa 4 de PROPUESTA-ALUMNO-ADMIN.md.
// Puerta.jsx deja la lógica y la lectura en `window.__EST` = { E, leer } (public/cuenta/estadisticas.js); acá sólo se piden y se juntan.
// alcance: «todos» (el administrador) o «mios» (el profesor: los alumnos que tienen su uid en `docente`).
import { useEffect, useState } from "react";
import { useGente } from "./useHabilitaciones.js";

export function useAvance(alcance) {
  const g = useGente();
  const [est, setEst] = useState({ cargando: true, error: "", filas: [], fallaron: [], hoy: "" });
  useEffect(() => {
    if (g.cargando) return;
    if (g.error) { setEst({ cargando: false, error: g.error, filas: [], fallaron: [], hoy: "" }); return; }
    const x = window.__EST, h = window.__HAB;
    if (!x || !h) { setEst({ cargando: false, error: "No hay conexión con la base: recargá la página.", filas: [], fallaron: [], hoy: "" }); return; }
    let vivo = true;
    const yo = h.api.yo, { E, leer } = x, hoy = E.hoyLocal();
    const alumnos = g.personas.filter((p) => p.rol === "alumno" && p.activo === true && (alcance === "todos" || p.docente === yo.id));
    setEst((s) => ({ ...s, cargando: true }));
    leer.diasDe(alumnos, E.desdeLectura(hoy)).then(({ filas, fallaron }) => {
      if (vivo) setEst({ cargando: false, error: "", fallaron, hoy, filas: filas.map((f) => ({ alumno: f.alumno, docs: f.docs, r: E.resumir(f.docs, hoy) })) });
    }).catch((e) => { if (vivo) setEst({ cargando: false, error: "Algo falló: " + ((e && (e.message || e.code)) || "sin detalle") + ".", filas: [], fallaron: [], hoy }); });
    return () => { vivo = false; };
  }, [g.cargando, g.error, g.personas, alcance]);
  return { ...est, personas: g.personas, actualizar: g.recargar };
}
