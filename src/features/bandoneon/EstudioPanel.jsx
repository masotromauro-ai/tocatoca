// El panel «Estudio diario» de la pestaña Bandoneón (estudio-1, 22-dic-2026, pedido de Mariano). Sólo dibuja: el reloj y el sonido están en useEstudio.js
// y la armonía en shared/bandoneon/estudio.js.

import { ESC_ENT } from "../../shared/bandoneon/camino.js";
import { ESTUDIOS, FORMAS, FUELLES, ORDENES, ORDENES_PENTA, alAzar, esMelodia, faltaParaCambiar, grados, raicesDe, soloEscala } from "../../shared/bandoneon/estudio.js";
import { nombreLat, noteIdx, CHROMATIC } from "../../shared/teoria/notas.js";
import { nc } from "../../shared/teoria/color.js";
import { txtSobre } from "../../shared/teoria/etiquetas.js";
import { UI_FONT, uiGhost, uiLabel, uiPlay } from "../../shared/ui/tema.js";
import { Desplegable } from "../../shared/ui/ayudas.jsx";
import { COL_ABRE, COL_CIERRA } from "./FuellePiezas.jsx";
import { BPM_MAX, BPM_MIN, FIGS } from "./useEstudio.js";

export const COLOR_ESTUDIO = "#fb923c";
const fila = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(118px,1fr))", gap: 8, marginTop: 10 };

const FINES = [["para", "Parar"], ["repite", "Repetir"], ["sigue", "Otra tonalidad"]];
// estudio-3 (Mariano: «voy a ver si hay un botón que se lo puede parar»): qué hace al terminar la escala, a la vista y no en un menú
function AlTerminar({ e }) {
  return (
    <div data-estudio-fin="" role="group" aria-label="Al terminar la escala" style={{ display: "flex", alignItems: "center", gap: 5, fontFamily: UI_FONT }}>
      <span style={{ fontSize: 12, color: "#9a9aa0", whiteSpace: "nowrap" }}>Al terminar:</span>
      {FINES.map(([v, t]) => { const on = e.prefs.fin === v; return <button key={v} data-fin={v} aria-pressed={on} onClick={() => e.poner("fin", v)}
        style={{ ...uiGhost, fontSize: 12.5, fontWeight: 600, padding: "6px 10px", whiteSpace: "nowrap", color: on ? "#101012" : "#cfcfd4", background: on ? COLOR_ESTUDIO : "transparent", borderColor: on ? COLOR_ESTUDIO : "#2a2a2e" }}>{t}</button>; })}
    </div>
  );
}

// Para qué lado va el fuelle ahora y, cuando falta poco, que está por cambiar (estudio-4)
function Fuelle({ e }) {
  if (!e.est || e.est.fue === "uno") return null;
  const abre = e.est.pasos[e.pos].fue === "abre", col = abre ? COL_ABRE : COL_CIERRA, f = faltaParaCambiar(e.est, e.pos), avisa = f > 0 && f <= 4;
  return (
    <div data-estudio-fuelle={abre ? "abre" : "cierra"} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 34, marginBottom: 6, padding: "0 12px", borderRadius: 9, background: col, color: "#101012", fontFamily: UI_FONT, fontSize: 15, fontWeight: 800 }}>
      <span>{abre ? "⟵ Abriendo" : "Cerrando ⟶"}</span>
      <span style={{ marginLeft: "auto", fontSize: 13, fontWeight: 700, visibility: avisa ? "visible" : "hidden" }}>{abre ? "Cerrá en" : "Abrí en"} <span data-no-traducir="">{f}</span></span>
    </div>
  );
}

// La tira de arriba del teclado mientras el estudio está abierto: en el teléfono el panel queda abajo y los mandos tienen que estar junto a las teclas
export function EstudioTira({ e }) {
  const paso = e.est && e.est.pasos[e.pos], b = { ...uiGhost, fontSize: 16, padding: "7px 12px" }, t = { ...uiGhost, fontSize: 12.5, fontWeight: 600, padding: "6px 10px", whiteSpace: "nowrap" };
  return (
    <div data-estudio-tira="" style={{ marginBottom: 6, scrollMarginTop: 60 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 4, minHeight: 40, marginBottom: 4, fontFamily: UI_FONT }}>
      <button onClick={e.corre ? e.parar : e.empezar} disabled={!e.est} style={uiPlay(e.corre, { padding: "8px 14px" })}>{e.corre ? "■ Parar" : "▶ Empezar"}</button>
      <button aria-label="Paso anterior" disabled={!e.est || e.pos === 0} onClick={() => e.ir(e.pos - 1)} style={b}>‹</button>
      <span style={{ flex: "1 1 0", minWidth: 0, textAlign: "center", fontSize: 18, fontWeight: 800, color: "#fff" }}>{e.cuenta ? e.cuenta : paso ? `${paso.romano} · ${paso.nombre}` : ""}
        {e.est && esMelodia(e.est.orden) && <span data-estudio-paso={paso.fuera ? "fuera" : "escala"} style={{ display: "block", fontSize: 12, fontWeight: 600, color: paso.fuera ? COLOR_ESTUDIO : "#9a9aa0" }}>{paso.fuera ? "Nota de paso" : "De la escala"}</span>}
      </span>
      <button aria-label="Paso siguiente" disabled={!e.est || e.pos >= e.est.pasos.length - 1} onClick={() => e.ir(e.pos + 1)} style={b}>›</button>
    </div>
    <Fuelle e={e} />
    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
      <AlTerminar e={e} />
      <span style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 6, marginLeft: "auto" }}>
        {e.est && alAzar(e.est.orden) && <button data-otra-melodia="" onClick={e.otraMelodia} style={{ ...t, color: COLOR_ESTUDIO }}>↻ Otra melodía</button>}
        <button onClick={() => e.poner("mano", e.prefs.mano === "R" ? "L" : "R")} title="Cambiar de mano la escala y los acordes" style={{ ...t, color: COLOR_ESTUDIO }}>⇄ Cambiar de mano</button>
        <button onClick={e.cerrar} style={t}>✕ Sacar del teclado</button>
      </span>
    </div>
    </div>
  );
}

export function EstudioPanel({ e }) {
  const { prefs: p, poner, est, pos, corre } = e, der = p.mano === "R", penta = soloEscala(p.tipo), sola = penta || p.sin, vuelta = p.forma === "vuelta" && !sola;   // sola: sin acordes (las pentatónicas, siempre)
  const paso = est && est.pasos[pos];
  // Un botón por acorde (en «vuelta», cada uno abarca su escala entera). En los estudios largos, uno por cada nota de la escala: lleva a la próxima vez que aparece
  const mel = !!est && esMelodia(est.orden), largo = !!est && !(mel && !sola) && (!!est.mapas || (est.fue === "dos" && !vuelta)), acordes = !est ? [] : largo ? grados(est) : est.pasos.map((x, i) => ({ x, i })).filter(({ x }) => x.ataca);
  const pide = !vuelta && esMelodia(p.orden);   // la melodía trae su ritmo y no tiene sentido
  const igual = (a, b) => a.tipo === b.tipo && a.esc.midi % 12 === b.esc.midi % 12;
  const actual = largo ? acordes.findIndex(({ x }) => igual(x, paso)) : acordes.reduce((a, c, k) => (c.i <= pos ? k : a), 0);
  const saltarA = (x, i) => { if (!largo) return e.ir(i); const k = est.pasos.findIndex((q, j) => j > pos && igual(q, x)); e.ir(k < 0 ? i : k); };
  const mano = (t, c) => <span style={{ flex: "1 1 0", minWidth: 0, textAlign: "center", fontSize: 13, fontWeight: 700, color: "#ececec" }}><span style={{ ...uiLabel, display: "block", fontSize: 9 }}>{t}</span>{c}</span>;
  return (
    <div data-estudio="" style={{ fontFamily: UI_FONT }}>
      <div role="group" aria-label="Qué estudiar" style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {ESTUDIOS.map(([id, t], k) => { const on = (k === 1) === penta; return <button key={id} data-estudio-cual={id} aria-pressed={on} onClick={() => e.cambiarEstudio(id)}
          style={{ ...uiGhost, flex: "1 1 0", minWidth: 0, minHeight: 42, fontSize: 13.5, fontWeight: 650, padding: "8px 6px", color: on ? "#101012" : "#cfcfd4", background: on ? COLOR_ESTUDIO : "transparent", borderColor: on ? COLOR_ESTUDIO : "#3a3a40" }}>{t}</button>; })}
      </div>
      <p style={{ margin: "0 0 8px", fontSize: 12, color: "#9a9aa0", lineHeight: 1.45 }}>{sola ? "Toca una sola mano, sin acordes. Con ⇄ cambia de mano." : "Una mano toca la escala y la otra, al mismo tiempo, los acordes que salen de ella."}</p>
      <button data-estudio-cambiar="" onClick={() => poner("mano", der ? "L" : "R")} title="Cambiar de mano la escala y los acordes"
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: 10, cursor: "pointer", background: "#0e0e10", border: `1px solid ${COLOR_ESTUDIO}66`, fontFamily: UI_FONT }}>
        {mano("Mano izquierda", der ? (sola ? "—" : "Acordes") : "Escala")}<span aria-hidden="true" style={{ fontSize: 18, color: COLOR_ESTUDIO }}>⇄</span>{mano("Mano derecha", der ? "Escala" : sola ? "—" : "Acordes")}
      </button>

      <div style={fila}>
        <Desplegable etiqueta="Tonalidad" valor={p.root} opciones={raicesDe(p.tipo).map((r) => [r, nombreLat(r)])} onChange={(v) => poner("root", v)} />
        <Desplegable etiqueta="Escala" valor={p.tipo} opciones={ESTUDIOS[penta ? 1 : 0][2].map((t) => [t, ESC_ENT.find((x) => x.id === t).nombre])} onChange={(v) => poner("tipo", v)} />
        {!penta && <Desplegable etiqueta="Acordes" valor={p.sin ? "no" : p.sept ? "7" : "3"} opciones={[["3", "Tríadas"], ["7", "Con séptima"], ["no", "Sin acordes"]]} onChange={(v) => { if (v !== "no") poner("sept", v === "7"); poner("sin", v === "no"); }} />}
        {!vuelta && <Desplegable etiqueta="Orden" valor={p.orden} opciones={penta ? ORDENES_PENTA : ORDENES} onChange={(v) => poner("orden", v)} />}
        {!vuelta && <Desplegable etiqueta="Recorrido" valor={p.todo ? "todo" : "una"} opciones={[["todo", "Todo el teclado"], ["una", "Una octava"]]} onChange={(v) => poner("todo", v === "todo")} />}
        {(vuelta || !alAzar(p.orden)) && <Desplegable etiqueta="Sentido" valor={p.dir} opciones={[["ida", "↑↓ Sube y baja"], ["sube", "↑ Sube"], ["baja", "↓ Baja"]]} onChange={(v) => poner("dir", v)} />}
        <div style={{ gridColumn: "span 2" }}><Desplegable etiqueta="Fuelle" valor={vuelta && p.fue === "cuatro" ? "dos" : p.fue} opciones={vuelta ? FUELLES.filter((f) => f[0] !== "cuatro") : pide ? FUELLES.map((f) => (f[0] === "cuatro" ? ["cuatro", "Cambia en cada compás"] : f)) : FUELLES} onChange={(v) => poner("fue", v)} /></div>
        {!sola && <div style={{ gridColumn: "span 2" }}><Desplegable etiqueta="Cómo" valor={p.forma} opciones={FORMAS} onChange={(v) => poner("forma", v)} /></div>}
        {!pide && <Desplegable etiqueta="Cada nota" valor={p.fig} opciones={FIGS} onChange={(v) => poner("fig", v)} />}
      </div>
      {pide && <p data-estudio-melodia="" style={{ margin: "10px 0 0", fontSize: 12, color: "#9a9aa0", lineHeight: 1.45 }}>{p.orden === "paso" ? "Ocho compases distintos cada vez. Algunas notas están fuera de la escala: van en un tiempo débil y resuelven a medio tono." : "Ocho compases distintos cada vez, con notas de la escala. Con «Otra melodía» sale una nueva."}</p>}

      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button data-estudio-tocar="" disabled={!est} onClick={corre ? e.parar : e.empezar} style={uiPlay(corre, { padding: "9px 20px", fontSize: 14 })}>{corre ? "■ Parar" : "▶ Empezar"}</button>
        <button aria-label="Paso anterior" disabled={!est || pos === 0} onClick={() => e.ir(pos - 1)} style={{ ...uiGhost, fontSize: 16, padding: "8px 12px" }}>‹</button>
        <button aria-label="Paso siguiente" disabled={!est || pos >= est.pasos.length - 1} onClick={() => e.ir(pos + 1)} style={{ ...uiGhost, fontSize: 16, padding: "8px 12px" }}>›</button>
        <span data-estudio-ahora="" aria-live="off" style={{ fontSize: 15, fontWeight: 800, color: "#fff" }}>{e.cuenta ? e.cuenta : e.abierto && paso ? `${paso.romano} · ${paso.nombre}` : ""}</span>
        {e.abierto && <button onClick={e.cerrar} style={{ ...uiGhost, marginLeft: "auto" }}>✕ Sacar del teclado</button>}
      </div>
      {!e.abierto && <div style={{ marginTop: 10 }}><AlTerminar e={e} /></div>}
      <label style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: "#ececec", minWidth: 62 }}>♩ = {p.bpm}</span>
        <input aria-label="Tempo" type="range" min={BPM_MIN} max={BPM_MAX} step="1" value={p.bpm} onChange={(x) => poner("bpm", Number(x.target.value))} style={{ flex: 1, minWidth: 0, accentColor: COLOR_ESTUDIO }} />
      </label>

      {est ? <div data-estudio-acordes="" style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 10 }}>
        {acordes.map(({ x, i }, k) => { const col = nc(CHROMATIC[noteIdx(CHROMATIC[x.acorde.reduce((a, b) => (b.rot === "R" ? b : a), x.acorde[0] || x.esc).midi % 12])]), on = e.abierto && k === actual; return (
          <button key={i} aria-pressed={on} onClick={() => saltarA(x, i)} style={{ flex: "0 0 auto", minWidth: 46, padding: "5px 7px", borderRadius: 9, cursor: "pointer", fontFamily: UI_FONT, textAlign: "center", lineHeight: 1.2,
            background: on ? col : col + "22", color: on ? txtSobre(col) : "#ececec", border: `2px solid ${on ? "#fff" : col + "88"}` }}>
            <span style={{ display: "block", fontSize: 10, opacity: .85 }}>{x.romano}</span><b style={{ fontSize: 13 }}>{largo && !x.acorde.length ? x.nombre.replace(/\d+$/, "") : x.nombre}</b>
          </button>); })}
      </div> : <p style={{ fontSize: 12, color: "#c9a25a", margin: "10px 0 0" }}>El teclado no tiene completo este estudio: probá con otro fuelle o con la otra mano.</p>}

      <div style={fila}>
        {!sola && <Desplegable etiqueta="Suena" valor={p.suena} opciones={[["las2", "Las dos manos"], ["escala", "Sólo la escala"], ["acordes", "Sólo los acordes"]]} onChange={(v) => poner("suena", v)} />}
        <Desplegable etiqueta="Metrónomo" valor={p.metro ? "si" : "no"} opciones={[["si", "Prendido"], ["no", "Apagado"]]} onChange={(v) => poner("metro", v === "si")} />
      </div>
    </div>
  );
}
