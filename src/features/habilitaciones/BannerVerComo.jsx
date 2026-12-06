// BannerVerComo-2 (6-dic-2026) — la franja de «Ver como…»: mientras está, la app se ve como la ve un alumno (uno concreto, o uno cualquiera con
// el perfil que se elija) o un profesor. Es una vista previa de pantalla: no cambia nada en la base ni usa la cuenta de nadie.
import { UI_FONT } from "../../shared/ui/tema.js";

const PERFILES = { basico: ["Básico", []], teoria: ["Con teoría", ["teoria", "codigo"]], completo: ["Completo", ["teoria", "codigo", "bandoneon", "entrenador", "chord", "prog", "biblioteca", "modos"]] };

export function BannerVerComo({ verComo, salir, cambiarPerfil }) {
  const H = window.__HAB && window.__HAB.H;
  const perfiles = H ? Object.entries(H.PERFILES).map(([k, p]) => [k, p.etiqueta, p.extras]) : Object.entries(PERFILES).map(([k, [e, x]]) => [k, e, x]);
  const profesor = verComo.vista === "profesor";
  return (
    <div role="status" className="banner-ver-como" style={{ background: "#241a05", borderBottom: "1px solid #6b5a1f", padding: "7px 12px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontFamily: UI_FONT, fontSize: 12.5, color: "#f2d77a", position: "sticky", top: 0, zIndex: 40 }}>
      <span>👁 Estás viendo la app como <b>{verComo.nombre}</b>{verComo.perfil ? ` (${verComo.perfil})` : ""}.{profesor ? " Vista previa: nada se guarda." : verComo.generico ? "" : " «Mis tareas» muestra las tuyas."}</span>
      {verComo.generico && (
        <span style={{ display: "flex", gap: 5 }}>
          {perfiles.map(([k, et, ex]) => (
            <button key={k} className="perfil-previa" aria-pressed={verComo.perfil === et} onClick={() => cambiarPerfil(ex, et)}
              style={{ fontFamily: UI_FONT, fontSize: 11.5, fontWeight: 600, padding: "3px 10px", borderRadius: 999, cursor: "pointer", border: "1px solid #f2d77a", background: verComo.perfil === et ? "#f2d77a" : "transparent", color: verComo.perfil === et ? "#0a0a0b" : "#f2d77a" }}>{et}</button>
          ))}
        </span>
      )}
      <button onClick={salir} style={{ marginLeft: "auto", fontFamily: UI_FONT, fontSize: 12, fontWeight: 700, padding: "5px 12px", borderRadius: 999, border: "1px solid #f2d77a", background: "#f2d77a", color: "#0a0a0b", cursor: "pointer" }}>Salir de esta vista</button>
    </div>
  );
}
