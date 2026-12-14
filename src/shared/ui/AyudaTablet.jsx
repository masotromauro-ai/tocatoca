// AyudaTablet-1 (10-dic-2026): los pasos para tocar en el iPad sin que nada interrumpa (aparato.js dice por qué). Se ve en la hoja de configuración de las
// pantallas de práctica; en un iPad que no tiene la app instalada, abierta de entrada.
import { UI_FONT } from "./tema.js";
import { PASOS_IPAD, esIOS, instalada } from "./aparato.js";

export function AyudaTablet() {
  const ios = esIOS(), app = instalada();
  return (
    <details data-ayuda-tablet="" open={ios && !app} style={{ fontFamily: UI_FONT, background: "#121214", border: "1px solid #2a2a2e", borderRadius: 12, padding: "10px 12px" }}>
      <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 700, color: "#ececec" }}>📱 Tocar sin interrupciones en el iPad{ios ? (app ? " · ✓ abierta como app" : " · conviene abrirla como app") : ""}</summary>
      <ol style={{ margin: "10px 0 0", paddingLeft: 20, display: "grid", gap: 8 }}>
        {PASOS_IPAD.map(([t, d]) => <li key={t} style={{ fontSize: 13, color: "#c8c8cc", lineHeight: 1.45 }}><b style={{ color: "#ececec" }}>{t}.</b> {d}</li>)}
      </ol>
    </details>
  );
}
