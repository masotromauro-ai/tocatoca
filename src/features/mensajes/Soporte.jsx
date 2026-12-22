// soporte-1 (22-dic-2026, Mauro: «una pestaña clara de dejar comentarios, fotos y pedidos para el chat de programación que se va a ir listando en el panel como
// consultas o pedidos o reclamos de mal funcionamiento»; reglas v22): lo que el administrador y los profesores le dejan al chat de programación. Con una explicación corta
// arriba, tres tipos (consulta, pedido, algo que no funciona), una foto opcional y, abajo, lo que dejó cada uno con su estado y la respuesta.
import { useEffect, useRef, useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { achicarFoto } from "./adjuntos.js";

const caja = { fontFamily: UI_FONT, background: "#121214", border: "1px solid #232327", borderRadius: 14, padding: "12px 14px" };
const chico = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 42, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#ececec" };

export function Soporte({ msg, previa = false }) {
  const { S, api } = msg, sop = api.soporte;
  const [tipo, setTipo] = useState("reclamo"), [texto, setTexto] = useState(""), [foto, setFoto] = useState(null), [aviso, setAviso] = useState(""), [mando, setMando] = useState(false);
  const [mios, setMios] = useState(null), [fotos, setFotos] = useState({}), archivo = useRef(null);
  useEffect(() => (previa ? undefined : sop.escuchar(setMios, () => { setAviso("No se pudo leer lo que dejaste."); setMios([]); })), [sop, previa]);
  const elegirFoto = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    setAviso("Preparando la foto…");
    try { const a = await achicarFoto(f, S.MAX_FOTO); setFoto({ mime: a.mime, datos: a.datos, url: msg.M.urlDe(a.mime, a.datos) }); setAviso(""); }
    catch (x) { setAviso(x.message || "No se pudo preparar la foto."); }
  };
  const mandar = async () => {
    if (previa || mando) return;
    const pr = S.problemaDeSoporte(tipo, texto, foto); if (pr) { setAviso(pr); return; }
    setMando(true); setAviso("");
    try { await sop.enviar(tipo, texto, foto && { mime: foto.mime, datos: foto.datos }); setTexto(""); setFoto(null); setAviso("Listo: se lo dejaste al chat de programación."); }
    catch (x) { setAviso(x && x.code === "soporte" ? x.message : "No se pudo mandar. Revisá la conexión y probá de nuevo."); }
    setMando(false);
  };
  const verFoto = async (id) => {
    try { const d = await sop.foto(id); setFotos((f) => ({ ...f, [id]: msg.M.urlDe(d.mime, d.datos) })); } catch (e) { setFotos((f) => ({ ...f, [id]: "" })); }
  };
  const hoy = Date.now();
  return (
    <div data-soporte style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: 12, display: "grid", gap: 12, alignContent: "start", fontFamily: UI_FONT, color: "#ececec" }}>
      <div data-soporte-explicacion style={{ ...caja, background: "#0f1a18", borderColor: "#27564f", fontSize: 13.5, lineHeight: 1.5, color: "#c9d8d4" }}>
        <b style={{ color: "#9fe0b0" }}>El chat de programación</b> es quien arma y arregla BandoMaps. Dejale acá una <b>consulta</b>, un <b>pedido</b> o un reclamo de algo que <b>no funciona</b>
        (con una foto si ayuda): se lista en el panel de Mauro y, abajo, ves en qué está y qué se contestó. Esto no es el chat con los alumnos ni con los profesores.
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="radiogroup" aria-label="Qué dejás">
        {S.TIPOS.map((t) => (
          <button key={t.id} data-soporte-tipo={t.id} role="radio" aria-checked={tipo === t.id} onClick={() => setTipo(t.id)} disabled={previa}
            style={{ ...chico, flex: 1, minWidth: 110, borderColor: tipo === t.id ? "#2dd4bf" : "#2a2a2e", background: tipo === t.id ? "#10262a" : "#121214" }}>{t.icono} {t.rotulo}</button>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: 12.5, color: "#8a8a90" }}>{S.TIPOS.find((t) => t.id === tipo).ayuda}</p>
      <textarea data-soporte-texto value={texto} onChange={(e) => setTexto(e.target.value)} rows={5} maxLength={S.MAX_TEXTO_SOPORTE} disabled={previa} aria-label="Qué querés dejar"
        placeholder={previa ? "Vista previa: no se manda nada" : tipo === "reclamo" ? "¿Qué estabas haciendo y qué pasó?" : tipo === "pedido" ? "¿Qué querés que se agregue o cambie?" : "Escribí tu consulta…"}
        style={{ resize: "vertical", boxSizing: "border-box", width: "100%", padding: "10px 12px", borderRadius: 12, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontFamily: UI_FONT, fontSize: 16, lineHeight: 1.4 }} />
      {foto && <div data-soporte-foto style={{ display: "flex", alignItems: "center", gap: 10 }}><img src={foto.url} alt="Foto por mandar" style={{ height: 64, borderRadius: 8 }} /><button onClick={() => setFoto(null)} style={chico} aria-label="Quitar la foto">✕ Quitar</button></div>}
      {aviso && <p role="status" data-soporte-aviso style={{ margin: 0, fontSize: 13, color: /^Listo/.test(aviso) ? "#9fe0b0" : "#ffb3a8" }}>{aviso}</p>}
      <div style={{ display: "flex", gap: 8 }}>
        <input ref={archivo} type="file" accept="image/*" onChange={elegirFoto} style={{ display: "none" }} data-soporte-archivo />
        <button data-soporte-foto-boton onClick={() => archivo.current && archivo.current.click()} disabled={previa || !!foto} style={{ ...chico, opacity: previa || foto ? 0.4 : 1 }}>📷 Sumar una foto</button>
        <button data-soporte-enviar onClick={mandar} disabled={previa || mando || !texto.trim()} style={{ ...chico, flex: 1, background: "#ececec", color: "#101012", fontWeight: 700, opacity: previa || mando || !texto.trim() ? 0.4 : 1 }}>Dejarlo</button>
      </div>
      <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "#6a6a70", marginTop: 8 }}>Lo que dejaste</div>
      {mios === null && !previa && <p style={{ color: "#8a8a90", fontSize: 14, margin: 0 }}>Cargando…</p>}
      {(previa || (mios && mios.length === 0)) && <p data-soporte-vacio style={{ color: "#8a8a90", fontSize: 14, margin: 0 }}>Todavía no dejaste nada.</p>}
      {(mios || []).map((x) => {
        const t = S.rotuloDeTipo(x.tipo);
        return (
          <div key={x.id} data-soporte-item={x.estado} style={caja}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12.5, color: "#9a9aa0" }}>
              <span>{t.icono} {t.rotulo} · {msg.M.horaDe(x.en, hoy)}</span>
              <b data-soporte-estado style={{ color: x.estado === "hecho" ? "#9fe0b0" : x.estado === "descartado" ? "#ffb3a8" : "#c4c4ca" }}>{S.ESTADOS[x.estado] || x.estado}</b>
            </div>
            <div style={{ fontSize: 14.5, lineHeight: 1.45, whiteSpace: "pre-wrap", overflowWrap: "anywhere", marginTop: 4 }}>{x.texto}</div>
            {x.foto && (fotos[x.id] ? <img src={fotos[x.id]} alt="Foto adjunta" style={{ display: "block", maxWidth: "100%", maxHeight: 260, borderRadius: 10, marginTop: 6 }} />
              : <button data-soporte-ver-foto onClick={() => verFoto(x.id)} style={{ ...chico, marginTop: 6 }}>{fotos[x.id] === "" ? "Ya no está" : "📷 Ver la foto"}</button>)}
            {x.respuesta && <div data-soporte-respuesta style={{ marginTop: 8, padding: "8px 10px", borderRadius: 10, background: "#0f1a18", border: "1px solid #27564f", fontSize: 13.5, lineHeight: 1.45, whiteSpace: "pre-wrap" }}><b style={{ color: "#9fe0b0" }}>Respuesta:</b> {x.respuesta}</div>}
          </div>
        );
      })}
    </div>
  );
}
