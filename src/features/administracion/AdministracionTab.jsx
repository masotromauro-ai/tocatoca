// AdministracionTab-6 (26-dic-2026: la «i» que explica cada puerta) · AdministracionTab-5 (22-dic-2026, interfaz-1: seis puertas; los alumnos y los profesores pasaron a «Personas») · AdministracionTab-4 (etapa 5: Contenido; etapa 4: Estadísticas; etapa 3: Habilitaciones y Profesores) (6-dic-2026) — el inicio de la Administración (sólo administrador): puertas grandes a lo que ya existe.
// Lo que todavía no está (profesores, habilitaciones, estadísticas, contenido) se dice con su etapa, en gris, y no se puede tocar.
// No decide nada: `irA` lo pasa App.jsx. Plan: PROPUESTA-ALUMNO-ADMIN.md.
import { UI_FONT } from "../../shared/ui/tema.js";
import { Explica } from "../../shared/ui/Explica.jsx";
import { useGente } from "../../shared/useHabilitaciones.js";

const PUERTAS = [
  { id: "manual", icono: "📖", titulo: "Manual", texto: "Cómo se manejan los alumnos y para qué sirve cada parte.", tab: "manual" },
  { id: "cuentas", icono: "👥", titulo: "Cuentas", texto: "Invitar, activar o suspender, y cambiar el rol.", enlace: "/usuarios.html" },
  { id: "niveles", icono: "🪜", titulo: "Niveles", texto: "Qué ejercicios y herramientas trae cada nivel.", tab: "niveles" },
  { id: "habilitaciones", icono: "✔", titulo: "Habilitaciones", texto: "Lo que proponen los profesores, para aprobar.", tab: "habilitaciones" },
  { id: "estadisticas", icono: "📈", titulo: "Estadísticas", texto: "Cuánto practican todos, con qué y cómo les va.", tab: "estadisticas" },
  { id: "contenido", icono: "♫", titulo: "Contenido", texto: "Las canciones y los dedos de la Práctica guiada.", tab: "contenido" },
  { id: "desarrollo", icono: "🛠", titulo: "Desarrollo", texto: "Bajar una parte para cambiarla con tu chat, y las preguntas.", tab: "desarrollo" },
  { id: "avanzado", icono: "⚙", titulo: "Avanzado", texto: "Lo técnico: medidas, editor y ajustes.", tab: "avanzado" },
];
const PRONTO = [];   // lo que todavía no está (se dice con su etapa); hoy está todo lo planeado para esta vista
const tarjeta = { textAlign: "left", background: "#131315", border: "1px solid #2a2a2e", borderRadius: 16, padding: "18px 16px", color: "#ececec", cursor: "pointer", textDecoration: "none", display: "block", flex: 1, minWidth: 0 };

export function AdministracionTab({ irA, acciones }) {
  const g = useGente();
  const hab = window.__HAB, pendientes = hab && !g.cargando && !g.error ? g.personas.filter((p) => p.rol === "alumno" && hab.H.pendiente(g.hab[p.id])).length : 0;
  return (
    <div className="stagger" style={{ fontFamily: UI_FONT }}>
      <h2 style={{ fontFamily: "'Inter',system-ui,sans-serif", fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", color: "#f0f0f2", margin: "4px 0 4px" }}>Administración</h2>
      <p style={{ fontSize: 12.5, color: "#8a8a90", margin: "0 0 14px" }}>Cómo funciona el sitio. Los alumnos y los profesores están en «Personas».</p>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
        {PUERTAS.map((p) => {
          const cuerpo = (<><span style={{ fontSize: 24 }}>{p.icono}</span><span style={{ display: "block", fontSize: 16, fontWeight: 700, margin: "6px 0 3px" }}>{p.titulo}{p.id === "habilitaciones" && pendientes > 0 && <span className="insignia-pendientes" style={{ marginLeft: 8, fontSize: 11, padding: "2px 8px", borderRadius: 999, background: "#f2d77a", color: "#0a0a0b" }}>{pendientes} por aprobar</span>}</span><span style={{ display: "block", fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.45 }}>{p.texto}</span></>);
          const ir = p.enlace ? () => { location.href = p.enlace; } : () => irA(p.tab);
          return <div key={p.id} style={{ position: "relative", display: "flex" }}>{p.enlace
            ? <a href={p.enlace} className="puerta-admin" style={tarjeta}>{cuerpo}</a>
            : <button className="puerta-admin" onClick={ir} style={tarjeta}>{cuerpo}</button>}<Explica id={p.id} titulo={p.titulo} abrir={ir} style={{ position: "absolute", top: 5, right: 5 }} /></div>;
        })}
      </div>
      {acciones && <div style={{ margin: "22px 0 0" }}>{acciones}</div>}
      {PRONTO.length > 0 && (<>
        <p style={{ fontSize: 14, fontWeight: 700, color: "#cfcfd4", margin: "22px 0 8px" }}>Próximamente</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {PRONTO.map(([t, e]) => (
            <span key={t} aria-disabled="true" style={{ fontSize: 12, padding: "7px 12px", borderRadius: 999, border: "1px dashed #2a2a2e", color: "#6a6a70" }}>{t} · {e}</span>
          ))}
        </div>
      </>)}
    </div>
  );
}
