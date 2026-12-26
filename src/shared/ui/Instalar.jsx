// Instalar-2 (26-dic-2026): lo usan el Manual del administrador y «Mis alumnos» del profesor (Mauro: «que los profesores también vean la instalación»). Instalar-1 (26-dic-2026, Mauro: «agregá estos pasos de instalación al manual de administración»): los pasos por aparato, con sus enlaces, y el mensaje listo para mandarle a un alumno.
// Se copia lo que se VE (innerText): así sale en el idioma elegido. El texto y los enlaces: shared/manual.js.
import { useRef, useState } from "react";
import { UI_FONT, TONO } from "./tema.js";
import { AZUL_PROFESOR, INSTALAR, MENSAJES_INSTALAR } from "../manual.js";

const letra = { fontSize: 15, lineHeight: 1.55, color: "#d0d0d6", margin: "0 0 10px" };
const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 650, minHeight: 44, padding: "9px 16px", borderRadius: 11, border: `1px solid ${TONO.linea}`, background: "transparent", color: TONO.texto, cursor: "pointer" };
const subtitulo = { fontSize: 15.5, fontWeight: 700, margin: "14px 0 8px", color: TONO.texto };
const completa = (u) => (u.startsWith("/") ? window.location.origin + u : u);

async function copiar(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch (e) { /* sin permiso: a la antigua */ }
  const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select();
  let bien = false; try { bien = document.execCommand("copy"); } catch (e) { /* no se pudo */ }
  t.remove(); return bien;
}

function Copiable({ rotulo, clave, children }) {
  const ref = useRef(null), [estado, setEstado] = useState("");
  const tocar = async () => { setEstado((await copiar(ref.current.innerText.trim())) ? "si" : "no"); setTimeout(() => setEstado(""), 2500); };
  return (
    <div style={{ marginBottom: 14 }}>
      <div ref={ref} data-mensaje={clave} style={{ fontSize: 14, lineHeight: 1.5, color: "#d0d0d6", border: `1px solid ${TONO.linea}`, borderRadius: 11, padding: "11px 13px", marginBottom: 8, overflowWrap: "anywhere", userSelect: "text" }}>{children}</div>
      <button data-copiar={clave} onClick={tocar} style={boton}>{estado === "si" ? "✓ Copiado" : estado === "no" ? "No se pudo copiar: marcá el texto y copialo" : rotulo}</button>
    </div>
  );
}

export function Instalar({ profesor = false }) {
  return (
    <div>
      {INSTALAR.map((a) => (
        <section key={a.id} data-instalar={a.id}>
          <h3 style={subtitulo}>{a.titulo}</h3>
          {a.enlaces.map(([rotulo, u]) => <p key={u} style={{ ...letra, marginBottom: 6 }}><a href={completa(u)} target="_blank" rel="noreferrer" style={{ color: TONO.texto, textDecoration: "underline", display: "inline-block", padding: "8px 0" }}>{profesor && u === "/administrador.html" ? AZUL_PROFESOR : rotulo}</a></p>)}
          <ol style={{ listStyle: "decimal", margin: 0, paddingLeft: 22 }}>{a.pasos.map((p) => <li key={p} style={{ ...letra, paddingLeft: 4 }}>{p}</li>)}</ol>
          {a.nota && <p style={{ ...letra, fontSize: 14, color: TONO.suave }}>{a.nota}</p>}
        </section>
      ))}
      <h3 style={subtitulo}>Para mandarle a un alumno</h3>
      <p style={letra}>Preguntale qué usa: ¿Android, iPhone o iPad? Copiá el mensaje que corresponda y mandáselo.</p>
      {MENSAJES_INSTALAR.map((m) => (
        <Copiable key={m.id} clave={m.id} rotulo={m.boton}>
          <div>{m.titulo}</div>
          {m.pasos.map(([t, u], i) => <div key={t}><span data-no-traducir>{i + 1}. </span><span>{t}</span>{u && <div data-no-traducir>{completa(u)}</div>}</div>)}
        </Copiable>
      ))}
    </div>
  );
}
