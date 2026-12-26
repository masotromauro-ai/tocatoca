// useHabilitaciones-2 (7-dic-2026: el Entrenador modo por modo) · useHabilitaciones-1 (6-dic-2026) — lo que la app sabe de las habilitaciones (etapa 3 de PROPUESTA-ALUMNO-ADMIN.md).
// Puerta.jsx carga public/cuenta/habilitaciones*.js y deja en `window.__HAB` = { api, H } (api: el acceso a la base de quien mira; H: la lógica pura)
// y, para un alumno, en `window.__EXTRAS` las herramientas VIGENTES (avisa con el evento «bm-hab»). Acá sólo se leen: nada toca el SDK.
import { useCallback, useEffect, useState } from "react";

/** Las herramientas habilitadas del alumno que está mirando (lista de ids de pestaña). */
export function useExtras() {
  const [x, setX] = useState(() => window.__EXTRAS || []);
  useEffect(() => {
    const f = () => setX(window.__EXTRAS || []);
    window.addEventListener("bm-hab", f); f();
    return () => window.removeEventListener("bm-hab", f);
  }, []);
  return x;
}
/** niveles-1 (10-dic-2026): lo que Puerta.jsx deja en window (`__LIMITE` del profesor, `__NIVEL` del alumno), escuchado igual que las herramientas. */
function useVentana(clave, inicial) {
  const [x, setX] = useState(() => (window[clave] === undefined ? inicial : window[clave]));
  useEffect(() => {
    const f = () => setX(window[clave] === undefined ? inicial : window[clave]);
    window.addEventListener("bm-hab", f); f();
    return () => window.removeEventListener("bm-hab", f);
  }, [clave]);   // eslint-disable-line react-hooks/exhaustive-deps
  return x;
}
/** El límite del profesor que mira (null = sin límite). */
export const useLimite = () => useVentana("__LIMITE", null);
/** El nivel del alumno que mira: {id, series} (series null = todas). */
export const useNivel = () => useVentana("__NIVEL", null);
/** Los paquetes de cada nivel (`config/niveles`), cuando terminan de bajar. */
export const useNivelesCfg = () => useVentana("__NIVELES_CFG", null);
/** La lógica de los niveles (public/cuenta/niveles.js), si ya bajó. */
export const niveles = () => (window.__HAB && window.__HAB.N) || null;

/** El catálogo (etiqueta, ícono, texto) de lo que se puede habilitar; vacío si todavía no bajó. */
export const catalogo = () => (window.__HAB && window.__HAB.H.CATALOGO) || [];

/** Lo que el inicio del alumno ofrece bajo «Más herramientas»: las pestañas habilitadas. El Entrenador también aparece si sólo se le habilitaron
 *  algunos modos (y dice cuáles). */
export function herramientasDelInicio(extras) {
  const H = window.__HAB && window.__HAB.H;
  if (!H) return [];
  return H.CATALOGO.filter((c) => extras.includes(c.id) || (c.id === "entrenador" && extras.some((x) => x.startsWith("entrenador:"))))
    .map((c) => {
      const m = c.id === "entrenador" && !extras.includes("entrenador") ? H.MODOS_ENTRENADOR.filter((x) => extras.includes(H.idModo(x.id))).map((x) => x.etiqueta) : [];
      return m.length ? { ...c, texto: "Para practicar: " + m.join(", ") + "." } : c;
    });
}

/** Por qué falló algo, en castellano. */
export function motivo(e) {
  const c = (e && e.code) || "";
  if (c === "permission-denied") return "La base no lo permitió. Si es la primera vez, falta publicar las reglas nuevas (firestore.rules).";
  if (c === "unavailable" || c === "network-request-failed") return "No hay conexión. Revisá internet y volvé a probar.";
  return "Algo falló: " + ((e && (e.message || c)) || "sin detalle") + ".";
}

/** Las personas y las habilitaciones de todos los alumnos que `yo` puede ver. */
export function useGente() {
  const [est, setEst] = useState({ cargando: true, error: "", personas: [], hab: {} });
  const cargar = useCallback(async () => {
    const h = window.__HAB;
    if (!h) { setEst({ cargando: false, error: "No hay conexión con la base: recargá la página.", personas: [], hab: {} }); return; }
    try {
      const personas = await h.api.personas();
      const hab = await h.api.habilitaciones(personas.filter((p) => p.rol === "alumno" && p.activo === true));
      setEst({ cargando: false, error: "", personas, hab });
    } catch (e) { setEst({ cargando: false, error: motivo(e), personas: [], hab: {} }); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);
  return { ...est, recargar: cargar };
}
