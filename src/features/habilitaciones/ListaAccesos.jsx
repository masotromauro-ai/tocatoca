// ListaAccesos-1 (26-dic-2026, Mauro: «tildando una lista de las disponibles… ordenadas por sección o categorías»): LA lista para tildar qué tiene un alumno. Es la misma en Administración → Niveles
// (los paquetes) y en la ficha de cada alumno. Sólo dibuja: qué hay y qué se guarda lo dice shared/accesos.js.
//   on(id) → true | false | "parte" · poner(ids, on) · nota(id) → qué tiene de particular esa línea ("" si nada)
import { useState } from "react";
import { createPortal } from "react-dom";
import { hojasDe, estadoDe } from "../../shared/accesos.js";
import { TONO } from "../../shared/ui/tema.js";
import { F } from "./habUi.jsx";

function Tilde({ estado, onClick, titulo, texto, nota, id, fuerte }) {
  return (
    <button role="checkbox" aria-checked={estado === "parte" ? "mixed" : estado} data-tilde={id} onClick={onClick}
      style={{ flex: 1, minWidth: 0, display: "flex", gap: 12, alignItems: "center", textAlign: "left", background: "transparent", border: 0, color: TONO.texto, cursor: "pointer", fontFamily: F, padding: "8px 2px", minHeight: 44 }}>
      <span aria-hidden="true" style={{ width: 22, height: 22, flexShrink: 0, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, border: `2px solid ${estado ? TONO.acento : "#55555c"}`, background: estado === true ? TONO.acento : "transparent", color: estado === true ? "#04211c" : TONO.acento }}>{estado === true ? "✓" : estado ? "–" : ""}</span>
      <span style={{ minWidth: 0 }}>
        <span style={{ fontSize: fuerte ? 15.5 : 14, fontWeight: fuerte ? 700 : 550 }}>{titulo}</span>
        {texto && <span style={{ display: "block", fontSize: 12.5, color: TONO.suave, lineHeight: 1.4 }}>{texto}</span>}
        {nota && <span data-nota style={{ display: "block", fontSize: 12.5, color: TONO.aviso, lineHeight: 1.4 }}>{nota}</span>}
      </span>
    </button>
  );
}

/** «Guardar» y lo que cambia: con cambios sin guardar flota abajo de todo (arriba del menú del teléfono), así no hay que ir a buscarlo al final de la lista. */
export function BarraGuardar({ flota, children }) {
  if (!flota) return <div data-barra-guardar="quieta" style={{ paddingTop: 12 }}>{children}</div>;
  return <><div style={{ height: 110 }} />{createPortal(
    <div data-barra-guardar="flota" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 45, background: "#17171a", borderTop: `1px solid ${TONO.linea}`, padding: "10px 16px 12px", fontFamily: F, color: TONO.texto }}>
      <div style={{ maxWidth: 720, margin: "0 auto", maxHeight: "34dvh", overflowY: "auto" }}>{children}</div>
    </div>, document.body)}</>;
}

export function ListaAccesos({ secciones, on, poner, nota = () => "" }) {
  const [abiertos, setAbiertos] = useState([]);
  const cuantas = (ids) => `${ids.filter((i) => on(i) === true).length} de ${ids.length}`;
  const comun = (ids) => (ids.every((i) => nota(i) === nota(ids[0])) ? nota(ids[0]) : "");   // si a todo el grupo le pasa lo mismo, se dice sin tener que abrirlo
  const grupo = (x, fuerte = false) => { const ids = hojasDe(x), e = estadoDe(ids, on); return <Tilde estado={e} id={x.id} fuerte={fuerte} titulo={x.titulo} texto={x.texto} nota={x.filas ? "" : x.hojas ? comun(ids) : nota(x.id)} onClick={() => poner(ids, e !== true)} />; };
  return (
    <div data-lista-accesos>
      {secciones.map((s) => (
        <section key={s.id} data-seccion={s.id} style={{ marginTop: 14, border: `1px solid ${TONO.linea}`, borderLeft: `3px solid ${s.color}`, borderRadius: 12, padding: "4px 12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>{grupo({ ...s, id: "seccion:" + s.id }, true)}<span data-cuantas style={{ fontSize: 12.5, color: TONO.suave, whiteSpace: "nowrap" }}>{cuantas(hojasDe(s))}</span></div>
          {s.filas.map((f) => {
            const ver = abiertos.includes(f.id), raras = f.hojas ? f.hojas.filter((h) => nota(h.id)).length : 0;
            return (
              <div key={f.id} style={{ borderTop: `1px solid ${TONO.linea}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>{grupo(f)}
                  {f.hojas && <button data-abrir={f.id} aria-expanded={ver} aria-label={(ver ? "Cerrar " : "Elegir de a uno en ") + f.titulo} onClick={() => setAbiertos((l) => (ver ? l.filter((x) => x !== f.id) : [...l, f.id]))}
                    style={{ background: "transparent", border: `1px solid ${raras ? TONO.aviso : TONO.linea}`, borderRadius: 10, color: TONO.suave, fontFamily: F, fontSize: 12.5, padding: "0 12px", minHeight: 38, cursor: "pointer", whiteSpace: "nowrap" }}><span>{cuantas(hojasDe(f))}</span> <span aria-hidden="true">{ver ? "▴" : "▾"}</span></button>}
                </div>
                {ver && <div style={{ paddingLeft: 30 }}>{f.hojas.map((h) => <div key={h.id} style={{ display: "flex", borderTop: `1px solid ${TONO.linea}` }}>{grupo(h)}</div>)}</div>}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
