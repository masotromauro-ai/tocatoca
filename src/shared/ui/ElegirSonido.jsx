// ElegirSonido-1 (30-dic-2026): con qué bandoneón suena la app (shared/audio/sonidos.js). Está en la cuenta, en ⚙ Ajustes de Canciones y en Bandoneón; vale para todo y queda en el aparato.
// Quien no tiene el segundo sonido no ve nada.
import { useSyncExternalStore } from "react";
import { SONIDOS, estado, escuchar, elegir } from "../audio/sonidos.js";
import { UI_FONT } from "./tema.js";

export function ElegirSonido({ estilo }) {
  const s = useSyncExternalStore(escuchar, estado);
  if (!s.hay) return null;
  const falla = s.elegido === "grave" && s.va === "falla";
  return (
    <div data-sonido={s.elegido} data-va={s.va} style={{ fontFamily: UI_FONT, ...estilo }}>
      <div role="group" aria-label="Sonido del bandoneón" style={{ display: "flex", gap: 2, padding: 3, borderRadius: 11, background: "#0b0b0c", border: "1px solid #26262a" }}>
        {SONIDOS.map(([id, rot]) => (
          <button key={id} type="button" data-elige-sonido={id} aria-pressed={s.elegido === id} onClick={() => elegir(id)}
            style={{ flex: 1, whiteSpace: "nowrap", fontFamily: UI_FONT, fontSize: 13, fontWeight: 600, padding: "8px 10px", border: 0, borderRadius: 8, cursor: "pointer", background: s.elegido === id ? "#26262a" : "transparent", color: s.elegido === id ? "#f0f0f2" : "#9c9ca3" }}>{rot}</button>
        ))}
      </div>
      {s.elegido === "grave" && s.va !== "listo" && <p role="status" style={{ margin: "6px 2px 0", fontSize: 12.5, color: falla ? "#ff8a80" : "#9c9ca3" }}>{falla ? "No se pudo bajar. Tocá «Más grave» para probar de nuevo." : "Bajando el sonido…"}</p>}
    </div>
  );
}
