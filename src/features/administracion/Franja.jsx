// Franja-2 (22-dic-2026, interfaz-1) — la navegación del equipo: UNA fila con sus salas (en el teléfono, abajo, como en cualquier app; en pantallas grandes, en el
// encabezado). Antes eran tres filas de botones arriba del contenido. El alumno no la ve. A dónde va cada sala lo dice shared/roles.js y lo ejecuta App.jsx (`irASala`).
import { UI_FONT } from "../../shared/ui/tema.js";

export const ESTILO_FRANJA = `
  .franja-rol{display:flex;gap:4px;font-family:${UI_FONT}}
  .franja-rol button{display:flex;align-items:center;justify-content:center;gap:7px;border:0;background:transparent;color:#9a9aa0;font:600 13.5px ${UI_FONT};padding:9px 14px;border-radius:10px;cursor:pointer;position:relative;white-space:nowrap}
  .franja-rol button[aria-current]{background:#1c1c20;color:#f2f2f4}
  .franja-rol .icono{font-size:15px;line-height:1}
  @media(max-width:767px){
    [data-barra-guardar=flota]{bottom:calc(62px + env(safe-area-inset-bottom,0px)) !important}
    .franja-rol{position:fixed;left:0;right:0;bottom:0;z-index:50;background:#0e0e10;border-top:1px solid #232327;padding:6px 6px calc(6px + env(safe-area-inset-bottom,0px))}
    .franja-rol button{flex:1 1 0;min-width:0;flex-direction:column;gap:4px;font-size:11px;padding:7px 2px;min-height:48px}
    .franja-rol button[aria-current]{background:transparent;color:var(--rol)}
    .franja-rol .icono{font-size:18px}
    .con-franja{padding-bottom:calc(76px + env(safe-area-inset-bottom,0px))}
  }`;

export function Franja({ franja, vista, salas, defs, sala, irASala, avisos = {} }) {
  if (!franja || !salas.length) return null;
  return (
    <nav aria-label={"Salas de " + franja.rotulo} className="franja-rol" data-rol={vista} style={{ "--rol": franja.color }}>
      {salas.map((id) => {
        const d = defs[id];
        return (
          <button key={id} data-sala-nav={id} onClick={() => irASala(id)} aria-current={sala === id ? "page" : undefined}>
            <span className="icono" aria-hidden="true">{d.icono}</span><span>{(vista === "admin" && d.etiquetaAdmin) || d.etiqueta}</span>
            {avisos[id] ? <span data-aviso-sala={id} role="img" aria-label="hay algo nuevo" style={{ width: 7, height: 7, borderRadius: "50%", background: franja.color, position: "absolute", top: 6, right: "calc(50% - 18px)" }} /> : null}
          </button>
        );
      })}
    </nav>
  );
}
