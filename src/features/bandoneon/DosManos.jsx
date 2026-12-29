// dosmanos-1 (27-dic-2026, Mariano): las piezas de una canción a dos manos en la pantalla de Canciones: elegir qué mano se practica, el metrónomo, y los dos teclados a la vista.
// Qué toca cada mano y con qué fuelle: shared/bandoneon/dosmanos.js · el reloj y el sonido: useCancion.js.
import { useMemo } from "react";
import { BTN_SIZE } from "../../shared/bandoneon/layouts.js";
import { UI_FONT } from "../../shared/ui/tema.js";
import { geometria } from "./ejecucionGeometria.js";

export const MANOS = [["R", "Derecha"], ["L", "Izquierda"], ["dos", "Las dos"]];

/** ¿Con qué mano practico? La otra suena sola (se puede apagar). Sólo en una canción a dos manos. */
export function QueMano({ g, boton, claro }) {
  const { prefs, setPref, practica } = g;
  return (
    <div data-que-mano={practica} style={{ display: "grid", gap: 8, fontFamily: UI_FONT }}>
      <div role="radiogroup" aria-label="Qué mano practico" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>
        {MANOS.map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={practica === v} data-practica={v} onClick={() => setPref("practica", v)}
          style={{ ...(practica === v ? claro : boton), minHeight: 46, padding: "0 6px", fontWeight: 700 }}>{t}</button>)}
      </div>
      {practica !== "dos" && <button type="button" data-otra-suena="" aria-pressed={prefs.otraSuena} onClick={() => setPref("otraSuena", !prefs.otraSuena)} style={{ ...(prefs.otraSuena ? claro : boton), minHeight: 38, padding: "0 12px", fontSize: 13, justifySelf: "center" }}>{practica === "R" ? "Suena la izquierda" : "Suena la derecha"}</button>}
    </div>
  );
}

/** Los dos teclados. El de la mano que se practica va más grande; con la pantalla parada van uno arriba del otro. Cada teclado tiene su columna de barras (`data-techo`). */
export function TecladosDos({ datos, area, practica, pintar, libre = 82 }) {   // `libre`: lo que ocupan los márgenes de arriba y de abajo
  const parada = area.h > area.w;
  const lados = useMemo(() => {
    const peso = (m) => (practica === "dos" ? 0.5 : (practica === "L") === (m === "izq") ? 0.64 : 0.36);
    return (parada && practica === "L" ? ["der", "izq"] : ["izq", "der"]).map((m) => {
      const w = Math.max(60, area.w * (parada ? 1 : peso(m)) - 16), h = Math.max(60, (area.h - libre) * (parada ? peso(m) : 1) - 8);
      const mejor = ["piano", "real"].map((f) => { const x = geometria(datos[m], f, m); return { m, x, k: Math.min(w / x.W, h / x.H, 3.2) }; }).reduce((a, b) => (b.k > a.k * 1.02 ? b : a));
      return { ...mejor, peso: peso(m), extra: Math.max(0, Math.min(mejor.x.sep - BTN_SIZE - 4, 3.8 / mejor.k)) };
    });
  }, [datos, area.w, area.h, practica, parada, libre]);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: parada ? "column" : "row", minWidth: 0, minHeight: 0 }}>
      {lados.map(({ m, x, k, peso, extra }) => {
        const mia = practica === "dos" || (practica === "L") === (m === "izq");
        return (
          <div key={m} data-techo="" data-teclado-mano={m} data-mia={mia ? "1" : "0"} style={{ flex: `${peso} 1 0`, minWidth: 0, minHeight: 0, display: "flex", opacity: mia ? 1 : 0.8 }}>
            <div style={{ margin: "auto", width: Math.ceil(x.W * k), height: Math.ceil(x.H * k), flexShrink: 0 }}>
              <div style={{ position: "relative", width: x.W, height: x.H, transform: `scale(${k})`, transformOrigin: "top left", background: "linear-gradient(145deg,#1d1d1d,#101010)", borderRadius: 16, touchAction: "none" }}>
                {x.items.map((it) => pintar(it, extra))}
              </div>
            </div>
          </div>);
      })}
    </div>
  );
}
