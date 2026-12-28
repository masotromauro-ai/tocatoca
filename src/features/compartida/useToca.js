// useToca-1 (28-dic-2026): quién toca y con qué, en una cuenta compartida (shared/compartida.js). En cualquier otra cuenta devuelve null y no hace nada.
import { useEffect, useState } from "react";

const RATO = 30 * 60 * 1000;   // si la app quedó de fondo más que esto y está en el inicio, vuelve a preguntar
export function useToca(activa) {
  const c = activa ? window.__COMPARTE || null : null, hay = !!c;
  const [quien, setQuien] = useState(""), [instrumento, setInstrumento] = useState("");
  useEffect(() => {
    if (!hay) return undefined;
    let desde = 0;
    const f = () => { if (document.visibilityState !== "visible") { desde = Date.now(); return; }
      if (desde && Date.now() - desde > RATO && window.__tab === "inicio") { window.__COMPARTE?.elegir(""); setQuien(""); setInstrumento(""); } desde = 0; };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [hay]);
  if (!c) return null;
  return { personas: c.personas, persona: c.personas.find((p) => p.id === quien) || null, instrumento,
    elegir: (id) => { c.elegir(id); setQuien(id); setInstrumento(""); }, conInstrumento: setInstrumento };
}
