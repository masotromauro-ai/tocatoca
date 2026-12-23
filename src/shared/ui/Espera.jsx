// espera-1 (23-dic-2026): lo que se ve mientras la entrada comprueba la cuenta. A los 10 s deja de decir sólo «Cargando…»: dice qué pasa y ofrece «Reintentar».
import { useEffect, useState } from "react";
import { LIMITE_MS, hayInternet, recargarSiHayNueva } from "../espera.js";

const txt = { fontSize: 14, lineHeight: 1.5, margin: "12px 0 0" };

/** `fallo`: ya se sabe que no se pudo (no hace falta esperar). */
export function Espera({ fallo = false, boton }) {
  const [tarda, setTarda] = useState(fallo), [red, setRed] = useState(null), [otra, setOtra] = useState(false);
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(async () => {
      if (!vivo) return;
      setTarda(true);
      const hay = await hayInternet(); if (!vivo) return;
      setRed(hay);
      if (hay) recargarSiHayNueva(() => vivo);
    }, fallo ? 0 : LIMITE_MS);
    return () => { vivo = false; clearTimeout(t); };
  }, [fallo]);
  if (!tarda) return <p style={{ fontSize: 13, color: "#8a8a90", lineHeight: 1.5, margin: "12px 0 0" }}>Cargando…</p>;
  return (
    <div data-espera={red === false ? "sin-red" : "tarda"} role="status">
      <p style={{ ...txt, color: "#ececec", fontWeight: 700 }}>{fallo ? "No se pudo comprobar tu cuenta." : "Está tardando más de lo normal."}</p>
      <p style={{ ...txt, color: "#b4b4ba", marginTop: 6 }}>{red === false ? "Parece que no hay internet. Revisá el wifi o los datos y probá de nuevo." : "Probá de nuevo. Si sigue igual, cerrá la app del todo y volvé a abrirla."}</p>
      <button type="button" data-reintentar="" disabled={otra} onClick={() => { setOtra(true); setTimeout(() => setOtra(false), 8000); location.reload(); }} style={{ ...boton, width: "100%", marginTop: 16 }}>{otra ? "Reintentando…" : "Reintentar"}</button>
    </div>
  );
}
