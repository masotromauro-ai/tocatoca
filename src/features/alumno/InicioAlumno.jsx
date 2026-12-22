// InicioAlumno-3 (11-dic-2026, Mauro: «la aplicación para alumnos es la versión más simplificada, buscando una estética actual y minimalista, y
// priorizando la velocidad y la funcionalidad»): el saludo con su nombre y su nivel, dos tarjetas grandes y, abajo, lo de consulta. Sin adornos de más.
// · InicioAlumno-2 (6-dic-2026: «Más herramientas», lo que se le habilitó). No decide nada: recibe `irA` de App.jsx; qué pestañas hay lo dice shared/roles.js.
import { UI_FONT } from "../../shared/ui/tema.js";

const TARJETAS = {
  guiada: { titulo: "Práctica guiada", texto: "Los botones se iluminan y los seguís de a uno.", color: "#a78bfa" },
  cancion: { titulo: "Canciones", texto: "Las notas caen en barras hasta el botón que hay que tocar.", color: "#2dd4bf" },
  calibrar: { titulo: "Calibrar mi bandoneón", texto: "Antes de usar el micrófono: tecla por tecla, para que la pantalla sepa qué suena cada una.", color: "#4dd0e1" },
};
const ENLACES = { mensajes: "💬 Mensajes", tareas: "Mis tareas", colors: "Colores", circle: "Quintas" };
const rotulo = { fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "#6a6a70", margin: "28px 0 10px" };

export function InicioAlumno({ irA, principales, consulta, extras = [], nombre = "", nivel = "", sinLeer = false }) {
  return (
    <div className="stagger" style={{ fontFamily: UI_FONT, maxWidth: 560, margin: "0 auto" }}>
      <p data-saludo style={{ margin: "8px 0 2px", fontSize: 13.5, color: "#8a8a90" }}>
        {nombre ? "Hola, " + nombre : "Hola"}{nivel && <span data-nivel-inicio style={{ marginLeft: 8, fontSize: 11.5, padding: "2px 9px", borderRadius: 999, border: "1px solid #2f2f35", color: "#b8b8be" }}>{nivel}</span>}
      </p>
      <h2 style={{ fontFamily: UI_FONT, fontSize: 24, fontWeight: 700, letterSpacing: "-0.01em", color: "#f2f2f4", margin: "0 0 18px" }}>¿Qué practicamos hoy?</h2>
      <div style={{ display: "grid", gap: 12 }}>
        {principales.map((id) => {
          const t = TARJETAS[id]; if (!t) return null;
          return (
            <button key={id} onClick={() => irA(id)} className="inicio-tarjeta"
              style={{ position: "relative", textAlign: "left", background: "#131315", border: "1px solid #232327", borderRadius: 20, padding: "22px 22px 22px 26px", color: "#ececec", cursor: "pointer", minHeight: 112, overflow: "hidden" }}>
              <span aria-hidden style={{ position: "absolute", left: 0, top: 18, bottom: 18, width: 4, borderRadius: 4, background: t.color }} />
              <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{t.titulo}</span>
                <span aria-hidden style={{ fontSize: 20, color: t.color }}>→</span>
              </span>
              <span style={{ display: "block", fontSize: 13.5, color: "#9a9aa0", lineHeight: 1.45, marginTop: 6 }}>{t.texto}</span>
            </button>
          );
        })}
      </div>
      {extras.length > 0 && (
        <>
          <p style={rotulo}>Más herramientas</p>
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))" }}>
            {extras.map((c) => (
              <button key={c.id} onClick={() => irA(c.id)} className="inicio-extra"
                style={{ textAlign: "left", background: "transparent", border: "1px solid #232327", borderRadius: 14, padding: "12px 14px", color: "#ececec", cursor: "pointer" }}>
                <span style={{ display: "block", fontSize: 14, fontWeight: 650 }}>{c.icono} {c.etiqueta}</span>
                <span style={{ display: "block", fontSize: 11.5, color: "#8a8a90", lineHeight: 1.4, marginTop: 3 }}>{c.texto}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 28 }}>
        {consulta.filter((id) => ENLACES[id]).map((id) => (
          <button key={id} onClick={() => irA(id)}
            style={{ fontFamily: UI_FONT, fontSize: 13, fontWeight: 600, padding: "9px 16px", borderRadius: 999, background: "#131315", border: "1px solid #232327", color: "#c4c4ca", cursor: "pointer" }}>
            {ENLACES[id]}{id === "mensajes" && sinLeer && <span data-mensajes-sin-leer aria-label="mensajes sin leer" style={{ marginLeft: 6, color: "#2dd4bf" }}>●</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
