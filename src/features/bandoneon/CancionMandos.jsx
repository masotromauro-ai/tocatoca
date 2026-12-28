// mandos-1 (10-dic-2026, Mauro: «una simplificación visual para que… la visualización del teclado sea lo más orgánico y limpio posible, teniendo los accesos
// ocultos la mayoría del tiempo… algún icono que quede disimulado… para configuraciones una punta y para arreglos de tiempo y de reproducción en la otra, y un botón
// de atrás en zonas que no queden cerca a la ejecución de los botones… la funcionalidad de solo abrir o solo cerrar, o abrir y cerrar de forma automática como
// opcionales bien grandes»). Las piezas de la pantalla de Canciones sin barras: las esquinas de arriba (lejos del teclado, que va abajo y al medio), las hojas
// que salen de cada costado y las tres opciones grandes del fuelle. No deciden nada: lo dice PracticaCancionTab.jsx.
import { UI_FONT } from "../../shared/ui/tema.js";

export const ESTILO_MANDOS = `
[data-esquina] { transition: opacity .25s; }
[data-esquina][data-tenue="1"] { opacity: .28; }
[data-esquina]:hover, [data-esquina]:focus-visible { opacity: 1; }
@keyframes hoja-izq { from { transform: translateX(-104%); } to { transform: none; } }
@keyframes hoja-der { from { transform: translateX(104%); } to { transform: none; } }
`;

const redondo = { fontFamily: UI_FONT, width: 46, height: 46, borderRadius: 23, border: "1px solid #ffffff2e", background: "rgba(16,16,18,.72)", color: "#ececec",
  fontSize: 20, lineHeight: "44px", textAlign: "center", padding: 0, cursor: "pointer", boxShadow: "0 6px 16px rgba(0,0,0,.45)" };

// mandos-2 (22-dic-2026, Mauro: «quizás los botones que están ocultos fueron muy ocultos y no los encontró»): quieta la canción, ⚙ y ⏱ dicen su nombre; sonando, vuelven a ser el dibujo solo
const conNombre = { width: "auto", padding: "0 16px", fontSize: 15, fontWeight: 650, whiteSpace: "nowrap" };

/** Dónde va el cartel del fuelle sin tapar las esquinas: con la canción quieta los botones llevan nombre y ocupan más. */
export function lugarCartel(ancho, sonando) {
  if (ancho < (sonando ? 640 : 720)) return { arriba: 62, costado: 8, grande: sonando && ancho > 700 };
  return { arriba: 8, costado: sonando ? 118 : 200, grande: ancho > (sonando ? 700 : 960) };
}

/** Las dos esquinas de arriba. Izquierda: ← volver y ⚙ configuración. Derecha: ▶/⏸ y ⏱ tiempo y reproducción. Mientras suena la canción se ven tenues. */
export function Esquinas({ tenue, fase, onAtras, onConfig, onTiempo, onPlay, hoja }) {
  const t = tenue ? "1" : "0";
  const play = fase === "va" || fase === "entre" ? ["⏸", "Pausa"] : fase === "pausa" ? ["▶", "Seguir"] : fase === "fin" ? ["↺", "Otra vez"] : ["▶", "Empezar"];
  return (<>
    <div data-esquina="izq" data-tenue={t} style={{ position: "absolute", top: "max(10px, env(safe-area-inset-top))", left: "max(10px, env(safe-area-inset-left))", zIndex: 9, display: "flex", gap: 10 }}>
      <button type="button" onClick={onAtras} style={redondo} aria-label="Salir de las canciones" title="Volver">←</button>
      <button type="button" data-abre-hoja="config" onClick={onConfig} aria-expanded={hoja === "config"} style={{ ...redondo, ...(tenue ? {} : conNombre), ...(hoja === "config" ? { background: "#ececec", color: "#101012" } : {}) }}
        aria-label="Configuración: canción, parte, fuelle y escucha" title="Canción, parte, fuelle, escucha">⚙{!tenue && <> <span>Canción</span></>}</button>
    </div>
    <div data-esquina="der" data-tenue={t} style={{ position: "absolute", top: "max(10px, env(safe-area-inset-top))", right: "max(10px, env(safe-area-inset-right))", zIndex: 9, display: "flex", gap: 10 }}>
      <button type="button" data-abre-hoja="tiempo" onClick={onTiempo} aria-expanded={hoja === "tiempo"} style={{ ...redondo, ...(tenue ? {} : conNombre), ...(hoja === "tiempo" ? { background: "#ececec", color: "#101012" } : {}) }}
        aria-label="Tiempo y reproducción: modo, velocidad, grabación" title="Modo, velocidad, grabación">⏱{!tenue && <> <span>Modo</span></>}</button>
      <button type="button" data-play={fase} onClick={onPlay} style={{ ...redondo, background: fase === "va" ? "rgba(16,16,18,.72)" : "#ececec", color: fase === "va" ? "#ececec" : "#101012" }} aria-label={play[1]} title={play[1]}>{play[0]}</button>
    </div>
  </>);
}

/** Una hoja que sale del costado (izquierda: configuración; derecha: tiempo). Se cierra con ✕ o tocando afuera. */
export function Hoja({ lado, titulo, onCerrar, children, id }) {
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 12 }} onPointerDown={(e) => { if (e.target === e.currentTarget) onCerrar(); }}>
      <div role="dialog" aria-label={titulo} data-hoja={id} style={{ position: "absolute", top: 0, bottom: 0, [lado === "izq" ? "left" : "right"]: 0, width: "min(440px, 92vw)", boxSizing: "border-box",
        background: "rgba(14,14,16,.97)", borderRight: lado === "izq" ? "1px solid #2a2a2e" : 0, borderLeft: lado === "izq" ? 0 : "1px solid #2a2a2e", boxShadow: "0 0 40px rgba(0,0,0,.7)",
        overflowY: "auto", touchAction: "pan-y", padding: "max(14px, env(safe-area-inset-top)) 16px 24px", display: "grid", gap: 16, alignContent: "start",
        animation: `${lado === "izq" ? "hoja-izq" : "hoja-der"} .18s ease-out` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <p style={{ flex: 1, margin: 0, fontFamily: UI_FONT, fontSize: 17, fontWeight: 700, color: "#ececec" }}>{titulo}</p>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" style={{ ...redondo, width: 40, height: 40, lineHeight: "38px", fontSize: 16, boxShadow: "none" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Un título chico de sección dentro de una hoja. */
export const Seccion = ({ titulo, children, ...resto }) => (
  <section {...resto} style={{ display: "grid", gap: 8 }}>
    <p style={{ margin: 0, fontFamily: UI_FONT, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#8a8a90", fontWeight: 700 }}>{titulo}</p>
    {children}
  </section>
);

const OPCIONES_FUELLE = [
  ["abre", "⟵ Sólo abriendo", "Todas las notas abriendo el fuelle.", "#4aa3ff"],
  ["cierra", "Sólo cerrando ⟶", "Todas las notas cerrando el fuelle.", "#ff8a3d"],
  ["auto", "⟷ Abrir y cerrar", "Automático: cambia de dirección donde conviene (en una pausa o en el primer tiempo).", "#d6d6da"],
];
/** Las tres maneras de usar el fuelle, bien grandes. La que esta mano no puede tocar entera no se elige (y dice cuántas notas faltan). */
export function FuelleGrande({ modo, falta, onElegir, detalle }) {
  return (
    <div data-fuelle-modo role="radiogroup" aria-label="Fuelle" style={{ display: "grid", gap: 8 }}>
      {OPCIONES_FUELLE.map(([v, t, sub, color]) => {
        const no = v !== "auto" && falta[v] > 0, si = modo === v;
        return (
          <button key={v} type="button" role="radio" aria-checked={si} data-fuelle-solo={v} disabled={no} onClick={() => onElegir(v)}
            style={{ fontFamily: UI_FONT, textAlign: "left", minHeight: 66, padding: "10px 16px", borderRadius: 14, cursor: no ? "not-allowed" : "pointer", opacity: no ? 0.4 : 1,
              border: `2px solid ${si ? color : "#2a2a2e"}`, background: si ? color + "22" : "#121214", color: "#ececec" }}>
            <span style={{ display: "block", fontSize: 20, fontWeight: 800, color: si ? color : "#ececec" }}>{t}{si ? "  ✓" : ""}</span>
            <span style={{ display: "block", fontSize: 12.5, color: "#a8a8ae", marginTop: 3 }}>{no ? `Esta canción no se puede tocar entera así con esta mano: faltan ${falta[v]} notas.` : sub}</span>
          </button>
        );
      })}
      {detalle && <p style={{ fontSize: 12, color: "#9a9aa0", margin: 0, lineHeight: 1.45 }}>{detalle}</p>}
    </div>
  );
}

/** El botón grande del medio cuando la canción no está andando: Empezar o Seguir, con lo que hay en cada esquina. */
export function PlayGrande({ fase, onPlay, modoTexto, children = null, arriba = null }) {
  if (fase !== "listo" && fase !== "pausa") return null;
  return (
    <div style={{ position: "absolute", left: "50%", top: arriba ?? "28%", transform: arriba === null ? "translate(-50%,-50%)" : "translateX(-50%)", zIndex: 8, display: "grid", justifyItems: "center", gap: 10, width: "min(420px, 86vw)", pointerEvents: "none" }}>
      <button type="button" data-play-grande={fase} onClick={onPlay} style={{ pointerEvents: "auto", fontFamily: UI_FONT, fontSize: 22, fontWeight: 800, padding: "16px 34px", borderRadius: 999,
        border: 0, background: "#ececec", color: "#101012", cursor: "pointer", boxShadow: "0 14px 34px rgba(0,0,0,.6)" }}>{fase === "pausa" ? "▶ Seguir" : "▶ Empezar"}</button>
      {children && <div style={{ pointerEvents: "auto", background: "rgba(10,10,11,.85)", borderRadius: 14, padding: 10, width: "100%", boxSizing: "border-box" }}>{children}</div>}
      <p style={{ margin: 0, textAlign: "center", fontFamily: UI_FONT, fontSize: 13, color: "#c8c8cc", background: "rgba(10,10,11,.7)", borderRadius: 10, padding: "6px 12px", lineHeight: 1.45 }}>
        {modoTexto}<br /><span style={{ color: "#8a8a90" }}>⚙ Canción: elegirla, sus partes, el fuelle y el micrófono · ⏱ Modo: velocidad y grabación</span></p>
    </div>
  );
}
