// afinacion-3 (22-dic-2026): el afinador de lengüetas, sólo para el profesor y el administrador. Nació con afinacion-2 (Mauro: «una pestaña de afinación que sea un asistente… capaz de escuchar las dos lengüetas»)
// y se rehízo con lo que contó Mariano al usarla: «apenas dejo de tocar la nota me desaparece el mensaje» (queda fijo), «tiene tantos números que se me confunde» (primero qué hacer, los números aparte),
// «voy a anotar lo que me dice, lengüeta por lengüeta» (la hoja) y «no termino de entender» (el manual). La cuenta: shared/bandoneon/lenguetas.js; el micrófono: useAfinador.js.
import { useEffect, useMemo, useRef, useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { CLAVES } from "../../shared/claves.js";
import { TOLERANCIA_INICIAL, anotar, diagnostico, laDelInstrumento, leerHoja } from "../../shared/bandoneon/lenguetas.js";
import { generalDe } from "../../shared/bandoneon/afinacion.js";
import { guardarRef, hzDe, leerRef } from "../../shared/audio/referencia.js";
import { nombreMidi } from "./PanelAfinacion.jsx";
import { leerAfinacion } from "./useAfinacion.js";
import { ReferenciaLa } from "./ReferenciaLa.jsx";
import { useAfinador } from "./useAfinador.js";
import { Fila, Hoja, Manual, Opciones, boton, claro, gris, num } from "./AfinadorPiezas.jsx";

const MIDIS = Array.from({ length: 61 }, (_, i) => 36 + i);
const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
function leerVer() {
  let v = {}; try { v = JSON.parse(lee(CLAVES.lenguetasVer) || "{}") || {}; } catch (e) {}
  return { numeros: v.numeros === true, tol: [3, 5, 8, 12].includes(v.tol) ? v.tol : TOLERANCIA_INICIAL, mano: v.mano === "izq" ? "izq" : "der", fuelle: v.fuelle === "cierra" ? "cierra" : "abre", leido: v.leido === true };
}

export function AfinadorTab() {
  const [activo, setActivo] = useState(false), [midiFijo, setMidiFijo] = useState(0), [una, setUna] = useState(false), [ver, setVer] = useState(leerVer), [hoja, setHoja] = useState(() => leerHoja(lee(CLAVES.lenguetas)));
  const [manual, setManual] = useState(!ver.leido), [copiado, setCopiado] = useState(false), [anotada, setAnotada] = useState(null), [ref, setRef] = useState(leerRef), medidas = useRef({}), [propone, setPropone] = useState(null), raiz = useRef(null);
  const { estado, error, olvidar } = useAfinador({ activo, midiFijo: midiFijo || null, una });
  const [general] = useState(() => { try { const g = generalDe(leerAfinacion().reg); return Number.isFinite(g) ? g : null; } catch (e) { return null; } });
  const poner = (k, v) => setVer((x) => { const y = { ...x, [k]: v }; guarda(CLAVES.lenguetasVer, y); return y; });
  const ponerHoja = (h) => { setHoja(h); guarda(CLAVES.lenguetas, h); };
  useEffect(() => { const f = (e) => { setRef(Number(e.detail) || 440); medidas.current = {}; setPropone(null); olvidar(); }; window.addEventListener("bandomaps-ref", f); return () => window.removeEventListener("bandomaps-ref", f); }, [olvidar]);
  useEffect(() => { document.body.style.overflowX = "hidden"; return () => { document.body.style.overflowX = ""; }; }, []);
  const an = estado && estado.muestra, fase = estado ? estado.fase : null, filas = useMemo(() => diagnostico(an, { tolerancia: ver.tol }), [an, ver.tol]);
  useEffect(() => { if (!an || !an.lista) return; medidas.current[an.midi] = an.lenguetas.map((l) => l.cents); setPropone(laDelInstrumento(medidas.current, an.ref)); }, [an]);
  const yaAnotada = !!an && !!anotada && anotada.midi === an.midi && anotada.cents === Math.round(an.lenguetas[0].cents);
  const alternarManual = () => { setManual((m) => !m); if (!ver.leido) poner("leido", true); };
  const copiar = async () => {
    // lo que se ve, así sale en el idioma elegido; una línea por nota
    const txt = [...raiz.current.querySelectorAll("[data-hoja-fila]")].map((f) => { const n = f.querySelector("input").value; return [...f.children].filter((x) => x.tagName === "DIV").map((x) => (x.children.length > 1 && x.style.gridColumn ? [...x.children].map((y) => y.textContent).join("; ") : x.textContent)).join(" → ") + (n ? " (" + n + ")" : ""); }).join("\n");
    try { await navigator.clipboard.writeText(txt); } catch (e) { const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (x) {} t.remove(); }
    setCopiado(true); setTimeout(() => setCopiado(false), 2000);
  };
  const CARTEL = { espera: an ? "Queda lo último que mediste. Tocá otra nota cuando quieras." : "Tocá una nota y sostenela.", juntando: "Seguí, sostené la nota…", midiendo: "Midiendo… un segundo más.", lista: "✓ Ya está: podés soltar." };
  return (
    <div ref={raiz} data-afinador="" style={{ position: "relative", fontFamily: UI_FONT, color: "#ececec", maxWidth: 760, margin: "0 auto", padding: "14px 14px 40px", display: "grid", gap: 14 }}>
      <ReferenciaLa general={general} estilo={{ position: "absolute", top: 12, right: 10 }} />
      <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, paddingRight: 90 }}>🎯 Afinar lengüetas</h2>
      <Manual abierto={manual} alternar={alternarManual} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <button data-afinador-escuchar="" onClick={() => setActivo((a) => !a)} aria-pressed={activo} style={{ ...(activo ? boton : claro), minWidth: 170, minHeight: 50, fontSize: 16 }}>{activo ? "⏹ Dejar de escuchar" : "🎤 Escuchar"}</button>
        <Opciones marca="una" rotulo="Qué suena" valor={una} onChange={setUna} opciones={[[false, "Las dos lengüetas"], [true, "Una sola"]]} />
      </div>
      {error && <p role="alert" style={{ margin: 0, color: "#ff8a80", fontSize: 14 }}>{error}</p>}
      {activo && !error && <div data-afinador-fase={fase || "abriendo"} role="status" style={{ fontSize: 17, fontWeight: 700, minHeight: 34, color: fase === "lista" ? "#3ddc84" : "#d6d6da" }}>{estado && estado.listo ? CARTEL[fase] : "Abriendo el micrófono…"}
        <div aria-hidden style={{ height: 4, borderRadius: 2, marginTop: 6, background: "#1c1c20" }}><div style={{ height: 4, borderRadius: 2, width: (fase === "juntando" ? 70 * estado.lleno : fase === "midiendo" ? 85 : fase === "lista" ? 100 : 0) + "%", background: fase === "lista" ? "#3ddc84" : "#4dd0e1" }} /></div></div>}
      {propone && <div data-afinador-propone="" style={{ padding: "12px 14px", borderRadius: 12, border: "1px solid #4dd0e166", background: "#0f1a1d", fontSize: 14, lineHeight: 1.5, display: "grid", gap: 8 }}>
        <span>Tus notas se apartan todas parecido: el bandoneón está afinado cerca de un La de {num(propone)} Hz. Con ese La vas a ver sólo las que están mal entre sí.</span>
        <button data-afinador-usar-la="" onClick={() => guardarRef(propone)} style={{ ...claro, justifySelf: "start" }}>Usar {num(propone)} Hz</button></div>}
      {an && (
        <div data-afinador-resultado="" data-midi={an.midi} data-lista={an.lista ? "si" : "no"} style={{ display: "grid", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}><b style={{ fontSize: 34, lineHeight: 1, color: "#4dd0e1" }}>{nombreMidi(an.midi)}</b>
            {!an.lista && fase === "espera" && <span data-afinador-corta="" style={{ fontSize: 13.5, color: "#e0b14a" }}>Fue corta: sostenela un poco más para estar seguro.</span>}</div>
          {filas.map((f) => <Fila key={f.cual} f={f} numeros={ver.numeros} />)}
          {ver.numeros && <p style={gris}>{num(an.objetivo, 2)} Hz es la altura exacta de esta nota con el La en {num(an.ref)} Hz.</p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <Opciones marca="mano" rotulo="Mano" valor={ver.mano} onChange={(v) => poner("mano", v)} opciones={[["izq", "Izquierda"], ["der", "Derecha"]]} />
            <Opciones marca="fuelle" rotulo="Fuelle" valor={ver.fuelle} onChange={(v) => poner("fuelle", v)} opciones={[["abre", "Abriendo"], ["cierra", "Cerrando"]]} />
            <button data-afinador-anotar="" onClick={() => { ponerHoja(anotar(hoja, { id: Date.now(), an, filas, mano: ver.mano, fuelle: ver.fuelle })); setAnotada({ midi: an.midi, cents: Math.round(an.lenguetas[0].cents) }); }} style={claro}>{yaAnotada ? "✓ Anotada" : "✎ Anotar"}</button>
          </div>
        </div>)}
      <Hoja hoja={hoja} poner={ponerHoja} copiar={copiar} copiado={copiado} />
      <details style={gris}>
        <summary style={{ cursor: "pointer", color: "#c8c8d0", minHeight: 32 }}>Más opciones</summary>
        <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
          <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 40 }}><input data-afinador-numeros="" type="checkbox" checked={ver.numeros} onChange={(e) => poner("numeros", e.target.checked)} style={{ width: 20, height: 20 }} /> Ver los números (hercios y centésimas)</label>
          <label style={{ display: "grid", gap: 4 }}>Qué nota mirar
            <select data-afinador-nota="" value={midiFijo} onChange={(e) => setMidiFijo(Number(e.target.value))} style={{ ...boton, maxWidth: 260 }}>
              <option value={0}>La que suene</option>
              {MIDIS.map((m) => <option key={m} value={m}>{nombreMidi(m)} · {num(hzDe(m, ref), 1)} Hz</option>)}
            </select></label>
          <label style={{ display: "grid", gap: 4 }}>Desde cuánto avisar
            <select data-afinador-tol="" value={ver.tol} onChange={(e) => poner("tol", Number(e.target.value))} style={{ ...boton, maxWidth: 260 }}>{[3, 5, 8, 12].map((v) => <option key={v} value={v}>{v} ¢</option>)}</select></label>
        </div>
      </details>
    </div>
  );
}
