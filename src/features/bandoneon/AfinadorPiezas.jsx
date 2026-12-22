// afinacion-3 (22-dic-2026, comentarios de Mariano): las piezas de «Afinar lengüetas»: qué hacer con cada lengüeta (en palabras; los números, aparte), la hoja para anotar y el manual.
import { useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { nombreMidi } from "./PanelAfinacion.jsx";

export const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 44, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#ececec" };
export const claro = { ...boton, background: "#ececec", color: "#101012" };
export const gris = { margin: 0, fontSize: 13.5, lineHeight: 1.55, color: "#a8a8b0" };
const COLOR = { bien: "#3ddc84", subir: "#ffb020", bajar: "#4dd0e1" };
const TEXTO = { bien: "✓ Está bien", subir: "▲ Subirla", bajar: "▼ Bajarla" };
const NOMBRE = { grave: "Lengüeta grave", aguda: "Lengüeta aguda", sola: "La lengüeta que suena" };
const CUAL = { grave: "la larga: da la nota", aguda: "la corta: una octava arriba", sola: "" };
export const num = (n, d = 1) => (Number.isFinite(n) ? n.toFixed(d).replace(".", ",") : "—");
const con = (n) => (n > 0 ? "+" : "") + String(n).replace(".", ",");

/** Dos o más opciones como botones pegados. */
export function Opciones({ valor, opciones, onChange, rotulo, marca }) {
  return (
    <div role="group" aria-label={rotulo} data-opciones={marca} style={{ display: "inline-flex", border: "1px solid #2a2a2e", borderRadius: 10, overflow: "hidden", maxWidth: "100%" }}>
      {opciones.map(([v, t]) => <button key={String(v)} data-valor={String(v)} aria-pressed={valor === v} onClick={() => onChange(v)} style={{ ...boton, border: 0, borderRadius: 0, padding: "0 12px", background: valor === v ? "#2a2a30" : "#121214", color: valor === v ? "#fff" : "#a8a8b0" }}>{t}</button>)}
    </div>
  );
}

export function Fila({ f, numeros }) {
  const pos = Math.max(0, Math.min(100, 50 + f.cents)), color = COLOR[f.accion];   // −50…+50 ¢ sobre una barra de 100
  return (
    <div data-lengueta={f.cual} data-accion={f.accion} style={{ padding: "12px 14px", borderRadius: 12, border: "1px solid " + (f.peor ? color : "#2a2a2e"), background: "#0e0e10" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "4px 14px", alignItems: "baseline" }}>
        <div><b style={{ fontSize: 15 }}>{NOMBRE[f.cual]}</b>{CUAL[f.cual] && <div style={{ fontSize: 12.5, color: "#8a8a92" }}>{CUAL[f.cual]}</div>}</div>
        <div style={{ textAlign: "right", whiteSpace: "nowrap" }}><b style={{ fontSize: 19, color }}>{TEXTO[f.accion]}</b>
          {f.accion !== "bien" && <div style={{ fontSize: 13.5, color: "#d6d6da" }}><span>{f.cuanto}</span> · <span>{f.pide} ¢</span></div>}</div>
      </div>
      <div aria-hidden style={{ position: "relative", height: 8, borderRadius: 4, background: "#1c1c20", marginTop: 10 }}>
        <div style={{ position: "absolute", left: "50%", top: -3, width: 2, height: 14, background: "#777" }} />
        <div style={{ position: "absolute", left: `calc(${pos}% - 7px)`, top: -3, width: 14, height: 14, borderRadius: 7, background: color }} />
      </div>
      {numeros && <div data-numeros="" style={{ fontSize: 13, color: "#a8a8b0", marginTop: 8 }}>{num(f.hz, 2)} Hz · {con(f.cents)} ¢</div>}
    </div>
  );
}

const manoDe = { der: "Mano derecha", izq: "Mano izquierda" }, fuelleDe = { abre: "abriendo", cierra: "cerrando" };
/** La hoja: lo anotado, la más nueva arriba. */
export function Hoja({ hoja, poner, copiar, copiado }) {
  const [seguro, setSeguro] = useState(false);
  if (!hoja.length) return null;
  return (
    <section data-hoja="" style={{ display: "grid", gap: 8, marginTop: 8 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, marginRight: "auto" }}>Mi hoja</h3>
        <button data-hoja-copiar="" onClick={copiar} style={boton}>{copiado ? "✓ Copiada" : "Copiar"}</button>
        <button data-hoja-borrar="" onClick={() => { if (seguro) poner([]); setSeguro(!seguro); }} onBlur={() => setSeguro(false)} style={{ ...boton, color: seguro ? "#ff8a80" : "#a8a8b0" }}>{seguro ? "¿Seguro? Borrar" : "Borrar todo"}</button>
      </div>
      <div data-hoja-lista="" style={{ display: "grid", gap: 6 }}>
        {hoja.map((x) => (
          <div key={x.id} data-hoja-fila="" style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "2px 10px", padding: "8px 12px", borderRadius: 10, background: "#0e0e10", border: "1px solid #1f1f23", fontSize: 14 }}>
            <div><b style={{ color: "#4dd0e1" }}>{nombreMidi(x.midi)}</b> · <span>{manoDe[x.mano] || ""}</span> · <span>{fuelleDe[x.fuelle] || ""}</span></div>
            <button aria-label="Borrar esta línea" onClick={() => poner(hoja.filter((y) => y.id !== x.id))} style={{ background: "none", border: 0, color: "#8a8a92", fontSize: 16, minWidth: 40, minHeight: 32, cursor: "pointer" }}>✕</button>
            <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: "2px 16px" }}>
              {x.filas.map((f) => <span key={f.cual}><span style={{ color: "#a8a8b0" }}>{NOMBRE[f.cual]}</span>: <b style={{ color: COLOR[f.accion] }}>{TEXTO[f.accion]}</b>{f.accion !== "bien" && <span> {Math.abs(f.cents)} ¢</span>}</span>)}
            </div>
            <input aria-label="Nota sobre esta lengüeta" placeholder="Algo para acordarte (opcional)" maxLength={120} value={x.nota || ""} onChange={(e) => poner(hoja.map((y) => (y.id === x.id ? { ...y, nota: e.target.value } : y)))}
              style={{ gridColumn: "1 / -1", minHeight: 36, boxSizing: "border-box", width: "100%", marginTop: 4, padding: "0 10px", borderRadius: 8, border: "1px solid #1f1f23", background: "#09090a", color: "#ececec", fontFamily: UI_FONT, fontSize: 14 }} />
          </div>))}
      </div>
      <p style={gris}>Queda guardada sólo en este aparato.</p>
    </section>
  );
}

const PASOS = [
  ["Elegí el La de tu bandoneón", "Está arriba a la derecha («La 440 Hz»). Si no lo sabés, dejalo como está y tocá cinco o seis notas de distintas partes del teclado: si todas dan parecido, la app te propone el La en el que está el instrumento. Si el La está mal elegido, te va a decir que corrijas todas."],
  ["No hace falta calibrar antes", "«Calibrar mi bandoneón» es para que las canciones reconozcan tus teclas. El afinador mide la altura directamente."],
  ["Tocá una sola nota y sostenela", "Unos dos o tres segundos, a un palmo del micrófono, con el fuelle parejo y sin forzar: con más presión la lengüeta cambia un poco de altura. Con volumen normal alcanza; importa más el silencio alrededor que tocar fuerte."],
  ["Cuando dice «Ya está», soltá", "El resultado queda en la pantalla hasta que toques otra nota. Leelo tranquilo."],
  ["Mirá qué lengüeta es", "Cada botón hace sonar dos: la grave, que es la larga y da la nota, y la aguda, que es la corta y suena una octava arriba. Abriendo y cerrando son otras dos lengüetas: medí el botón en los dos sentidos."],
  ["Anotala", "Elegí la mano y si fue abriendo o cerrando, y tocá «Anotar». Se arma una hoja con todo lo que hay que corregir, para tenerla a mano cuando desarmes."],
  ["Escuchá una sola", "Si tapaste una de las dos lengüetas o probás una placa suelta, elegí «Una sola». Usalo para saber cuál es cuál: fuera de la caja una lengüeta suena algo distinto, así que la medición que vale es con el instrumento armado."],
  ["Corregí de a poco y volvé a medir", "Para subirla se le saca muy poco material en la punta; para bajarla, cerca de la base, donde está remachada. Antes de limar, limpiala: a veces es sólo polvo u óxido."],
];
export function Manual({ abierto, alternar }) {
  return (
    <section data-manual="" style={{ border: "1px solid #2a2a2e", borderRadius: 12, background: "#0e0e10" }}>
      <button data-manual-abrir="" onClick={alternar} aria-expanded={abierto} style={{ ...boton, width: "100%", border: 0, background: "none", textAlign: "left" }}>{abierto ? "▾" : "▸"} <span>Cómo se usa</span></button>
      {abierto && <div style={{ padding: "0 14px 14px" }}>
        <ol style={{ margin: 0, paddingLeft: 22, listStyle: "decimal", display: "grid", gap: 10 }}>
          {PASOS.map(([t, x]) => <li key={t} style={{ fontSize: 14, lineHeight: 1.55 }}><b>{t}</b><div style={{ color: "#b8b8c0" }}>{x}</div></li>)}
        </ol>
        <p style={{ ...gris, marginTop: 12 }}><b>Los colores:</b> <span style={{ color: COLOR.subir }}>▲ naranja</span>, está baja y hay que subirla; <span style={{ color: COLOR.bajar }}>▼ celeste</span>, está alta y hay que bajarla; <span style={{ color: COLOR.bien }}>✓ verde</span>, está bien.</p>
        <p style={{ ...gris, marginTop: 6 }}><b>¢</b> es una centésima de semitono: 100 ¢ son un semitono entero. Hasta 5 ¢ casi no se nota.</p>
        <p style={{ ...gris, marginTop: 6 }}>No se graba nada: el sonido sólo se analiza en el aparato.</p>
        <button data-manual-listo="" onClick={alternar} style={{ ...claro, marginTop: 12 }}>Entendido</button>
      </div>}
    </section>
  );
}
