// BannerVerComo-1 (6-dic-2026) — la franja de «Ver como este alumno»: mientras está, la app se ve como la ve ese alumno
// (sólo lo que se le habilitó). Es una vista previa de pantalla: no cambia nada en la base ni usa su cuenta.
import { UI_FONT } from "../../shared/ui/tema.js";

export function BannerVerComo({ nombre, perfil, salir }) {
  return (
    <div role="status" className="banner-ver-como" style={{ background: "#241a05", borderBottom: "1px solid #6b5a1f", padding: "7px 12px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontFamily: UI_FONT, fontSize: 12.5, color: "#f2d77a", position: "sticky", top: 0, zIndex: 40 }}>
      <span>👁 Estás viendo la app como <b>{nombre}</b> ({perfil}). «Mis tareas» muestra las tuyas.</span>
      <button onClick={salir} style={{ marginLeft: "auto", fontFamily: UI_FONT, fontSize: 12, fontWeight: 700, padding: "5px 12px", borderRadius: 999, border: "1px solid #f2d77a", background: "#f2d77a", color: "#0a0a0b", cursor: "pointer" }}>Salir de esta vista</button>
    </div>
  );
}
