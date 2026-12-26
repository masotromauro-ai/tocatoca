// BannerVerComo-3 (10-dic-2026: por NIVEL —Principiante, Intermedio, Avanzado—, niveles-1) · BannerVerComo-2 (6-dic-2026) — la franja de «Ver como…»: mientras está,
// la app se ve como la ve un alumno (uno concreto, o uno cualquiera de un nivel) o un profesor. Es una vista previa de pantalla: no cambia nada en la base ni usa
// la cuenta de nadie.
import { UI_FONT } from "../../shared/ui/tema.js";
import { niveles } from "../../shared/useHabilitaciones.js";

export function BannerVerComo({ verComo, salir, cambiarNivel }) {
  const N = niveles();
  const profesor = verComo.vista === "profesor";
  return (
    <div role="status" className="banner-ver-como" style={{ background: "#241a05", borderBottom: "1px solid #6b5a1f", padding: "9px 60px 9px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontFamily: UI_FONT, fontSize: 12.5, color: "#f2d77a", position: "sticky", top: 0, zIndex: 40 }}>
      {verComo.fijo ? <span>Entraste como <b>alumno</b>.</span> : <span>Estás viendo la app como <b {...(verComo.generico || verComo.nombre === "un profesor" ? {} : { "data-nombre": "" })}>{verComo.nombre}</b>{verComo.perfil ? ` (${verComo.perfil})` : ""}.{profesor ? " Vista previa: nada se guarda." : verComo.generico ? "" : " «Mis tareas» muestra las tuyas."}</span>}
      {verComo.generico && N && (
        <span role="group" aria-label="Nivel" style={{ display: "flex", gap: 5 }}>
          {N.NIVELES.map((n) => (
            <button key={n.id} className="nivel-previa" data-nivel-previa={n.id} aria-pressed={verComo.nivel === n.id} onClick={() => cambiarNivel(n.id)}
              style={{ fontFamily: UI_FONT, fontSize: 11.5, fontWeight: 600, padding: "3px 10px", borderRadius: 999, cursor: "pointer", border: "1px solid #f2d77a", background: verComo.nivel === n.id ? "#f2d77a" : "transparent", color: verComo.nivel === n.id ? "#0a0a0b" : "#f2d77a" }}>{n.etiqueta}</button>
          ))}
        </span>
      )}
      {!verComo.fijo && <button onClick={salir} style={{ marginLeft: "auto", fontFamily: UI_FONT, fontSize: 12, fontWeight: 700, padding: "5px 12px", borderRadius: 999, border: "1px solid #f2d77a", background: "#f2d77a", color: "#0a0a0b", cursor: "pointer" }}>Salir de esta vista</button>}
    </div>
  );
}
