// EditorCancion-3 (28-dic-2026): «Abrir una partitura» y qué no se puede tocar · EditorCancion-2 (26-dic-2026, Mauro: el derecho a usar las partituras que carga cada usuario): no se guarda sin declararlo; las condiciones, en public/condiciones.html · EditorCancion-1 (7-dic-2026) — el formulario para cargar o corregir una canción (la usa el administrador y cada alumno con las suyas).
// Las notas se escriben como texto («Re4:3 Fa#4:1@2 R:1»): la forma y la cuenta están en texto.js. No guarda nada por su cuenta: devuelve la canción con `onGuardar`.
import { useState, useMemo } from "react";
import { cancionDeFormulario, formularioDeCancion } from "./texto.js";
import { noTocable, soloTocable } from "./tocable.js";
import { AbrirPartitura } from "./AbrirPartitura.jsx";

const F = "'DM Sans',system-ui,sans-serif";
const campo = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: 8, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontSize: 14, fontFamily: F };
const etq = { display: "block", fontSize: 12, color: "#9a9aa0", margin: "10px 0 4px", fontFamily: F };
const boton = (claro) => ({ fontFamily: F, fontSize: 14, fontWeight: 600, minHeight: 44, padding: "0 16px", borderRadius: 10, cursor: "pointer", border: "1px solid #2a2a2e", background: claro ? "#ececec" : "#121214", color: claro ? "#101012" : "#d6d6da" });

export function EditorCancion({ previa = null, titulo, onGuardar, onCancelar, guardando = false, aviso = "" }) {
  const [f, setF] = useState(() => (previa ? formularioDeCancion(previa) : { titulo: "", autor: "", credito: "", tonalidad: "", tempo: "80", compas: "4/4", mano: "R", texto: "", textoIzq: "" }));
  const [ver, setVer] = useState(false), [derecho, setDerecho] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const r = useMemo(() => cancionDeFormulario(f), [f]);
  const no = useMemo(() => (r.c ? noTocable(r.c) : null), [r]);
  const sacar = () => { const { texto, textoIzq, mano } = formularioDeCancion(soloTocable(r.c)); setF((x) => ({ ...x, texto, textoIzq, mano })); };
  const hay = f.texto.trim().length > 0;
  const total = r.c ? Math.max(...[...r.c.notas, ...(r.c.izq || [])].map((n) => n.t + n.d)) : 0;
  return (
    <div style={{ fontFamily: F, color: "#ececec" }} className="editor-cancion">
      <h3 style={{ margin: "0 0 4px", fontSize: 18 }}>{titulo || (previa ? "Corregir la canción" : "Una canción nueva")}</h3>
      {aviso && <p style={{ margin: "0 0 6px", fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.5 }}>{aviso}</p>}
      {!previa && <AbrirPartitura campo={campo} etq={etq} boton={boton} onAbrir={(x) => { setF(x); setDerecho(false); }} />}
      <label style={etq} htmlFor="ec-titulo">Título</label>
      <input id="ec-titulo" aria-label="Título" style={campo} value={f.titulo} onChange={set("titulo")} maxLength={120} />
      <label style={etq} htmlFor="ec-autor">Autor (si lo sabés)</label>
      <input id="ec-autor" aria-label="Autor" style={campo} value={f.autor} onChange={set("autor")} maxLength={120} />
      <label style={etq} htmlFor="ec-credito">Crédito (quién hizo el arreglo; podés pegar un enlace)</label>
      <input id="ec-credito" aria-label="Crédito" style={campo} value={f.credito} onChange={set("credito")} maxLength={400} />
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit,minmax(110px,1fr))" }}>
        <div><label style={etq} htmlFor="ec-tempo">Tempo (negras por minuto)</label><input id="ec-tempo" aria-label="Tempo" style={campo} inputMode="numeric" value={f.tempo} onChange={set("tempo")} /></div>
        <div><label style={etq} htmlFor="ec-compas">Compás</label><input id="ec-compas" aria-label="Compás" style={campo} value={f.compas} onChange={set("compas")} placeholder="4/4" /></div>
        <div><label style={etq} htmlFor="ec-mano">Mano</label>
          <select id="ec-mano" aria-label="Mano" style={campo} value={f.mano} onChange={set("mano")}><option value="R">Derecha</option><option value="L">Izquierda</option><option value="dos">Las dos manos</option></select></div>
        <div><label style={etq} htmlFor="ec-ton">Tonalidad</label><input id="ec-ton" aria-label="Tonalidad" style={campo} value={f.tonalidad} onChange={set("tonalidad")} placeholder="Sol menor" maxLength={40} /></div>
      </div>
      <label style={etq} htmlFor="ec-texto">{f.mano === "dos" ? "Mano derecha (clave de sol)" : "Las notas, una tras otra"}</label>
      <textarea id="ec-texto" aria-label="Las notas" style={{ ...campo, minHeight: 130, fontFamily: "'Courier New',monospace", lineHeight: 1.5 }} value={f.texto} onChange={set("texto")} spellCheck={false} placeholder="Re4:1 Mi4:1 Fa#4:2 R:1 Sol4:1@2" />
      {f.mano === "dos" && <>
        <label style={etq} htmlFor="ec-texto-izq">Mano izquierda (clave de fa)</label>
        <textarea id="ec-texto-izq" aria-label="Mano izquierda" style={{ ...campo, minHeight: 130, fontFamily: "'Courier New',monospace", lineHeight: 1.5 }} value={f.textoIzq} onChange={set("textoIzq")} spellCheck={false} placeholder="La2:1 Do3+Mi3:1 Do3+Mi3:1" />
      </>}
      <button type="button" onClick={() => setVer((v) => !v)} aria-expanded={ver} style={{ ...boton(false), minHeight: 36, marginTop: 6, fontSize: 12.5 }}>{ver ? "Ocultar cómo se escribe" : "¿Cómo se escribe?"}</button>
      {ver && (
        <p style={{ fontSize: 12.5, color: "#b8b8be", lineHeight: 1.6, margin: "8px 0 0" }}>
          Cada nota es <b>nombre + octava + : + duración</b>. La duración va en <b>tiempos</b> (la negra vale 1, la corchea 0,5, la blanca 2; cada nota de un tresillo, <code>1/3</code>). Ejemplos: <code>Re4:1</code> · <code>Fa#4:0.5</code> · <code>Mib4:3</code>.
          Un silencio es <code>R:1</code>. Para sugerir el dedo se agrega <code>@2</code> (dedos 1 a 5; <code>@1/2</code> si vale uno u otro): <code>Sol4:1@3</code>. El Do central es <code>Do4</code>; los nombres son en castellano (Do Re Mi Fa Sol La Si) con # o b. Para dividir la canción en <b>tandas o estrofas</b> que se practican por separado, se marca dónde empieza cada una: <code>[Estrofa_1]</code> <code>[Estribillo]</code> (el «_» es un espacio).
          {f.mano === "dos" && <span data-ayuda-dos style={{ display: "block", marginTop: 6 }}>A dos manos: un acorde se escribe con <code>+</code>, así: <code>Do3+Mi3+Sol3:2</code>. Si una mano lleva dos voces a la vez, se separan con <code>//</code> y la segunda empieza otra vez desde el principio: <code>Do2:4 // Mi3:1 Sol3:1 Mi3:1 Sol3:1</code>.</span>}
        </p>
      )}
      <div role="status" style={{ margin: "12px 0 0", fontSize: 13, lineHeight: 1.5, color: r.errores.length && hay ? "#e08a84" : "#9a9aa0" }}>
        {r.c ? `✓ ${r.c.notas.length + (r.c.izq ? r.c.izq.length : 0)} notas, ${Math.round(total * 100) / 100} tiempos (${Math.round(total * 60 / r.c.tempo)} segundos al tempo escrito).` : hay || f.titulo ? r.errores.map((e, i) => <span key={i} style={{ display: "block" }}>• {e}</span>) : "Escribí el título y las notas."}
      </div>
      {no && no.notas > 0 && <div data-no-tocable style={{ margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "#e8b86a" }}>
        <span>{`Hay ${no.notas} notas que no se pueden tocar: no están en el teclado, o no van juntas en la misma dirección del fuelle. Compases: ${no.compases.slice(0, 12).join(", ")}${no.compases.length > 12 ? "…" : ""}`}</span>
        <button type="button" onClick={sacar} style={{ ...boton(false), display: "block", minHeight: 40, marginTop: 6, fontSize: 13 }}>Sacar esas notas</button>
      </div>}
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 14, padding: "11px 12px", border: "1px solid #2a2a2e", borderRadius: 10, fontSize: 13.5, lineHeight: 1.5, cursor: "pointer" }}>
        <input type="checkbox" data-derecho checked={derecho} onChange={(e) => setDerecho(e.target.checked)} style={{ width: 20, height: 20, flex: "none", margin: 0 }} />
        <span><span>Tengo derecho a usar esta obra: es mía, está en dominio público o tengo permiso. Respondo por lo que cargo.</span> <a href="/condiciones.html" target="_blank" rel="noopener" style={{ color: "#ececec" }}>Condiciones de uso</a></span>
      </label>
      <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        <button type="button" disabled={!r.c || !derecho || guardando} onClick={() => r.c && derecho && onGuardar(r.c)} style={{ ...boton(true), opacity: !r.c || !derecho || guardando ? 0.45 : 1 }} data-guardar-cancion>{guardando ? "Guardando…" : "Guardar"}</button>
        <button type="button" onClick={onCancelar} style={boton(false)}>Cancelar</button>
      </div>
    </div>
  );
}
