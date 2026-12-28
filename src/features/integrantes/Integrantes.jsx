// Integrantes-1 (28-dic-2026, Mauro: «tiene que tener un pequeño administrador para definir los usuarios»; «hasta 5 integrantes en la misma cuenta»; «un selector que puede seleccionar el nivel»):
// quiénes tocan con esta cuenta. Se abre desde el botón redondo de la cuenta y desde «¿Quién toca?». La lógica y la base: public/cuenta/integrantes.js (`I`, `api`).
import { useState } from "react";
import { UI_FONT, TONO } from "../../shared/ui/tema.js";

const chico = { fontFamily: UI_FONT, fontSize: 14, minHeight: 44, padding: "0 12px", borderRadius: 12, border: `1px solid ${TONO.linea}`, background: "transparent", color: "#d0d0d6", cursor: "pointer" };
const campo = { fontFamily: UI_FONT, fontSize: 16, minHeight: 44, padding: "0 12px", borderRadius: 12, border: `1px solid ${TONO.linea}`, background: "#0e0e10", color: TONO.texto, boxSizing: "border-box", width: "100%", minWidth: 0 };
const POR_QUE = { vacio: "Escribí un nombre.", repetido: "Ya hay alguien con ese nombre.", lleno: "Ya son cinco, el máximo por cuenta.", lugares: "No quedan lugares en esta cuenta. Pedile a la administración que libere uno." };

function Nivel({ niveles, valor, elegir, ocupado, rotulo }) {
  return (
    <div role="radiogroup" aria-label={rotulo} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {niveles.map((n) => <button key={n.id} type="button" role="radio" aria-checked={valor === n.id} data-nivel-elegido={n.id} disabled={ocupado} onClick={() => elegir(n.id)} style={{ ...chico, fontSize: 13.5, ...(valor === n.id ? { borderColor: "#ececec", color: "#ececec", background: "#1f1f23" } : {}) }}>{n.etiqueta}</button>)}
    </div>
  );
}

export function Integrantes({ I, N, api, cuenta, fichas, cerrar }) {
  const grupo = I.grupoDe(cuenta, fichas), [nombre, setNombre] = useState(""), [nivel, setNivel] = useState("inicial");
  const [seguro, setSeguro] = useState(""), [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState("");
  const hacer = async (f) => {
    setOcupado(true); setMsg(""); setSeguro("");
    try { const e = await f(); setMsg(POR_QUE[e] || ""); return !e; } catch (e) { setMsg("No se pudo guardar. Revisá la conexión y probá otra vez."); return false; } finally { setOcupado(false); }
  };
  const alta = async (e) => { e.preventDefault(); if (await hacer(() => api.sumar(cuenta, fichas, nombre, nivel))) setNombre(""); };
  return (
    <div role="dialog" aria-modal="true" aria-label="Quiénes tocan con esta cuenta" data-integrantes onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}
      style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(0,0,0,.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14, fontFamily: UI_FONT }}>
      <div style={{ width: "100%", maxWidth: 460, maxHeight: "calc(100dvh - 28px)", overflowY: "auto", boxSizing: "border-box", background: "#131315", border: `1px solid ${TONO.linea}`, borderRadius: 20, padding: 20, color: TONO.texto }}>
        <h2 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 750 }}>Quiénes tocan con esta cuenta</h2>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.5, color: TONO.suave }}>Hasta cinco personas. Al abrir, la app pregunta quién toca. Cada una tiene su nivel, su avance y, si quiere, su profesor. Alcanza con el nombre o un apodo.</p>
        <div style={{ display: "grid", gap: 18 }}>
          {grupo.map((p, i) => (
            <div key={p.id} data-integrante={p.id} style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <input key={p.nombre} aria-label="Nombre" defaultValue={p.nombre} maxLength={30} disabled={ocupado} style={campo} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                  onBlur={async (e) => { const el = e.currentTarget; if (el.value.trim() !== p.nombre && !(await hacer(() => api.renombrar(cuenta, fichas, p.id, el.value)))) el.value = p.nombre || ""; }} />
                {i > 0 && <button type="button" data-sacar={p.id} disabled={ocupado} onClick={() => (seguro === p.id ? hacer(() => api.sacar(cuenta, p.id)) : setSeguro(p.id))} style={{ ...chico, flexShrink: 0, ...(seguro === p.id ? { borderColor: TONO.mal, color: TONO.mal } : {}) }}>{seguro === p.id ? "¿Sacar?" : "Sacar"}</button>}
              </div>
              {seguro === p.id && <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: TONO.suave }}>Su avance no se borra: si vuelve con el mismo nombre, sigue donde estaba.</p>}
              {I.eligeNivel(p) ? <Nivel niveles={N.NIVELES} rotulo="Su nivel" ocupado={ocupado} valor={N.nivelEfectivo(p.nivel)} elegir={(n) => N.nivelEfectivo(p.nivel) !== n && hacer(() => api.nivel(p.id, n))} />
                : <p data-con-profesor style={{ margin: 0, fontSize: 13.5, color: TONO.suave }}><b style={{ color: "#d0d0d6" }}>{N.etiquetaNivel(N.nivelEfectivo(p.nivel))}</b> · <span>El nivel lo decide su profesor.</span></p>}
            </div>
          ))}
        </div>
        {grupo.length < I.MAX_INTEGRANTES ? (
          <form onSubmit={alta} style={{ marginTop: 20, paddingTop: 18, borderTop: `1px solid ${TONO.linea}`, display: "grid", gap: 10 }}>
            <input data-nuevo-integrante aria-label="Nombre de quien se suma" placeholder="Nombre de quien se suma" value={nombre} maxLength={30} onChange={(e) => setNombre(e.target.value)} style={campo} />
            <Nivel niveles={N.NIVELES} rotulo="Nivel de quien se suma" valor={nivel} elegir={setNivel} ocupado={ocupado} />
            <button type="submit" data-sumar disabled={ocupado || !nombre.trim()} style={{ ...chico, background: "#ececec", color: "#101012", fontWeight: 700, opacity: nombre.trim() ? 1 : .5 }}>＋ Sumar</button>
          </form>
        ) : <p style={{ margin: "18px 0 0", fontSize: 13.5, color: TONO.suave }}>{POR_QUE.lleno}</p>}
        {msg && <p role="alert" style={{ margin: "12px 0 0", fontSize: 13.5, color: TONO.mal }}>{msg}</p>}
        <button type="button" data-cerrar-integrantes onClick={cerrar} style={{ ...chico, width: "100%", marginTop: 16 }}>Listo</button>
      </div>
    </div>
  );
}
