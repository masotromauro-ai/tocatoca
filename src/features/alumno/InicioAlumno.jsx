// InicioAlumno-2 (etapa 3: «Más herramientas», lo que se le habilitó) (6-dic-2026) — la pantalla de inicio del alumno: dos tarjetas grandes y, abajo, tres enlaces chicos.
// No decide nada: recibe `irA` de App.jsx. Qué pestañas hay lo dice shared/roles.js.
import { UI_FONT } from "../../shared/ui/tema.js";

const TARJETAS = {
  guiada: { icono: "◉", titulo: "Práctica guiada", texto: "Los botones se iluminan con su color y los seguís de a uno.", fondo: "linear-gradient(135deg,#1d1528,#121214 65%)" },
  cancion: { icono: "♫", titulo: "Canciones", texto: "Las notas caen en barras de color hasta el botón que hay que tocar.", fondo: "linear-gradient(135deg,#0f2421,#121214 65%)" },
};
const ENLACES = { tareas: "Mis tareas", colors: "Colores", circle: "Quintas" };

export function InicioAlumno({ irA, principales, consulta, extras = [] }) {
  return (
    <div className="stagger" style={{ fontFamily: UI_FONT }}>
      <h2 style={{ fontFamily: "'Libre Baskerville',serif", fontSize: 20, fontWeight: 700, color: "#ececec", margin: "4px 0 14px" }}>¿Qué querés practicar hoy?</h2>
      <div style={{ display: "grid", gap: 14 }}>
        {principales.map((id) => {
          const t = TARJETAS[id]; if (!t) return null;
          return (
            <button key={id} onClick={() => irA(id)} className="inicio-tarjeta"
              style={{ textAlign: "left", background: t.fondo, border: "1px solid #2a2a2e", borderRadius: 18, padding: "22px 20px", color: "#ececec", cursor: "pointer", minHeight: 120 }}>
              <span style={{ fontSize: 28, opacity: .9 }}>{t.icono}</span>
              <span style={{ display: "block", fontSize: 19, fontWeight: 700, margin: "6px 0 4px" }}>{t.titulo}</span>
              <span style={{ display: "block", fontSize: 13, color: "#9a9aa0", lineHeight: 1.45 }}>{t.texto}</span>
            </button>
          );
        })}
      </div>
      {extras.length > 0 && (
        <>
          <p style={{ fontSize: 10.5, letterSpacing: ".16em", textTransform: "uppercase", color: "#6a6a70", margin: "22px 0 8px" }}>Más herramientas</p>
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" }}>
            {extras.map((c) => (
              <button key={c.id} onClick={() => irA(c.id)} className="inicio-extra"
                style={{ textAlign: "left", background: "#131315", border: "1px solid #2a2a2e", borderRadius: 14, padding: "12px 12px", color: "#ececec", cursor: "pointer" }}>
                <span style={{ fontSize: 18, opacity: .85 }}>{c.icono}</span>
                <span style={{ display: "block", fontSize: 14, fontWeight: 700, margin: "3px 0 2px" }}>{c.etiqueta}</span>
                <span style={{ display: "block", fontSize: 11.5, color: "#8a8a90", lineHeight: 1.4 }}>{c.texto}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 22, paddingTop: 14, borderTop: "1px solid #1f1f22" }}>
        {consulta.filter((id) => ENLACES[id]).map((id) => (
          <button key={id} onClick={() => irA(id)}
            style={{ fontSize: 12.5, fontWeight: 600, padding: "8px 14px", borderRadius: 999, background: "transparent", border: "1px solid #2a2a2e", color: "#a8a8ae", cursor: "pointer" }}>
            {ENLACES[id]}
          </button>
        ))}
      </div>
    </div>
  );
}
