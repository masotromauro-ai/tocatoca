// calib-4 (14-dic-2026, Mauro: «una regulación de la capacidad de escucha del micrófono para que no escuche tanto y busque solamente la frecuencia… para estar seguros de que es la tecla lo que
// activa la sensibilidad»): el medidor de lo que oye el micrófono, con la marca del umbral (hay que pasarla para que algo cuente), el control del umbral y «Ajustar al ambiente» (oye 3 s de
// silencio y deja el umbral por encima del ruido). Las cuentas están en shared/audio/escucha.js (`pisoDe`, `umbralParaRuido`); acá sólo se dibuja. Se alimenta del evento `bandomaps-nivel`
// que manda cada escucha abierta: si no hay ninguna, no hay barra.
import { useEffect, useRef, useState } from "react";
import { guardarUmbral, leerUmbral, pisoDe, umbralParaRuido } from "../../shared/audio/escucha.js";
import { nombreNota } from "../../shared/bandoneon/probar.js";

const MIN = 1e-4, MAX = 1e-1;
const pos = (v) => Math.max(0, Math.min(1, Math.log(Math.max(MIN, v) / MIN) / Math.log(MAX / MIN)));

/** `sinControl`: sólo la barra (dentro de la calibración, donde no hay lugar para el resto). */
export function MedidorEscucha({ estilo, sinControl = false }) {
  const { boton } = estilo;
  const [nivel, setNivel] = useState(0), [umbral, setUmbral] = useState(leerUmbral), [midiendo, setMidiendo] = useState(false), [aviso, setAviso] = useState("");
  const [pico, setPico] = useState(null), mx = useRef(0), t = useRef(0), pq = useRef(0);
  useEffect(() => {
    const alNivel = (e) => { const v = e.detail; if (midiendo) mx.current = Math.max(mx.current, v); const q = Math.round(pos(v) * 40); if (q !== t.current) { t.current = q; setNivel(v); } };
    const alPico = (e) => { const p = e.detail; if (!p || !p.f || p.v < 1e-3) { if (pq.current !== -1) { pq.current = -1; setPico(null); } return; } const q = Math.round(p.f / 4); if (q !== pq.current) { pq.current = q; setPico(p.f); } };   // calib-5: la frecuencia que más suena
    const alUmbral = (e) => setUmbral(e.detail);
    window.addEventListener("bandomaps-nivel", alNivel); window.addEventListener("bandomaps-umbral", alUmbral); window.addEventListener("bandomaps-pico", alPico);
    return () => { window.removeEventListener("bandomaps-nivel", alNivel); window.removeEventListener("bandomaps-umbral", alUmbral); window.removeEventListener("bandomaps-pico", alPico); };
  }, [midiendo]);
  const ajustar = () => {
    setAviso(""); mx.current = 0; setMidiendo(true);
    setTimeout(() => { setMidiendo(false); const u = umbralParaRuido(mx.current); guardarUmbral(u); setAviso(mx.current > 0 ? `Listo: el ambiente llega a ${Math.round(pos(mx.current) * 100)} % de la barra; el umbral quedó en ${u}.` : "No oí nada: ¿está prendida la escucha?"); }, 3000);
  };
  const sobre = nivel >= pisoDe(umbral);
  return (
    <div data-medidor="" style={{ display: "grid", gap: 6 }}>
      <div role="meter" aria-label="Lo que oye el micrófono" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pos(nivel) * 100)} style={{ position: "relative", height: 12, borderRadius: 6, background: "#1b1b1e", overflow: "hidden" }}>
        <div data-nivel="" style={{ width: `${pos(nivel) * 100}%`, height: "100%", background: sobre ? "#3ddc84" : "#6b6b72", transition: "width .08s" }} />
        <div data-marca="" style={{ position: "absolute", left: `${pos(pisoDe(umbral)) * 100}%`, top: 0, bottom: 0, width: 2, background: "#ffd400" }} />
      </div>
      <span data-pico="" style={{ fontSize: 12, color: "#9a9aa0" }}>{pico ? `Lo que más suena: ${Math.round(pico)} Hz ≈ ${nombreNota(Math.round(69 + 12 * Math.log2(pico / 440)))}` : "Lo que más suena: —"}</span>
      {!sinControl && (<>
        <label style={{ display: "grid", gap: 4, fontSize: 12.5, color: "#c9c9ce" }}>
          <span>Umbral de escucha: <b>{umbral}</b> <span style={{ color: "#9a9aa0" }}>({umbral === 0 ? "oye todo, como antes" : umbral < 30 ? "sensible" : umbral < 60 ? "medio" : "exigente: sólo lo fuerte"})</span></span>
          <input data-umbral="" type="range" min={0} max={100} step={1} value={umbral} onChange={(e) => setUmbral(guardarUmbral(+e.target.value))} />
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <button data-ajustar-ambiente="" onClick={ajustar} disabled={midiendo} style={boton}>{midiendo ? "Escuchando el ambiente… no toques" : "🔇 Ajustar al ambiente"}</button>
          <span style={{ fontSize: 12, color: "#9a9aa0" }}>Barra verde = lo que oye pasa la marca amarilla. Con el ambiente en silencio la barra no tiene que pasarla; al tocar, sí.</span>
        </div>
        {aviso && <span role="status" style={{ fontSize: 12.5, color: "#9fe0b0" }}>{aviso}</span>}
      </>)}
    </div>
  );
}
