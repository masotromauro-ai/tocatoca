// probar-1 (14-dic-2026, Mauro: «una función de test en la pantalla de la carga de los botones y de los sonidos de cada botón, en el que al tocar el botón se esté mostrando en tiempo real cuál es la tecla»):
// el panel de «🔍 Probar botones» de la pestaña Bandoneón. Mientras se aprieta un botón dice QUÉ tecla es (id, mano, fuelle, nota, octava, altura real) y CÓMO suena (su grabación, la más cercana, o el
// sintetizador); al soltar queda el último, atenuado. Lo que se cuenta sale de shared/bandoneon/probar.js; el sonido lo toca la pestaña como siempre (esto sólo mira).
import { useEffect, useRef, useState } from "react";
import { buscarMuestra, muestraVale, muestraPorAltura, suenaAparte, OCTAVA_REAL } from "../../shared/audio/audio.js";
import { infoBoton, tipoDeSonido, TEXTO_SONIDO } from "../../shared/bandoneon/probar.js";

const COLOR = { propia: "#3ddc84", elegido: "#3ddc84", altura: "#ffd400", "propia-no-coincide": "#ff8a80", sintetizador: "#ff8a80" };

export function ProbarBotones({ bellows, leftBtns, rightBtns, pressedL, pressedR, getOct, onCerrar }) {
  const [ultimo, setUltimo] = useState(null), previos = useRef(new Set());
  const apretados = [...pressedL, ...pressedR];
  useEffect(() => {   // el último botón que se apretó (el que se soltó queda a la vista)
    const nuevos = apretados.filter((id) => !previos.current.has(id)); previos.current = new Set(apretados);
    if (nuevos.length) setUltimo(nuevos[nuevos.length - 1]);
  }, [pressedL, pressedR]);   // eslint-disable-line react-hooks/exhaustive-deps
  const info = (id) => {
    const btn = [...leftBtns, ...rightBtns].find((b) => b.id === id); if (!btn) return null;
    const oct = getOct(btn, bellows), probe = infoBoton({ btn, fuelle: bellows, oct, sonido: "sintetizador", octavaReal: OCTAVA_REAL }); if (!probe) return null;
    const propia = buscarMuestra(id.startsWith("L") ? "izq" : "der", bellows, id);
    const sonido = tipoDeSonido({ propia: !!propia, vale: muestraVale(propia, probe.midi), porAltura: !!muestraPorAltura(probe.midi), aparte: suenaAparte() });
    return { ...probe, sonido, texto: TEXTO_SONIDO[sonido] };   // el texto también: antes quedaba siempre «suena el sintetizador»
  };
  // Alto FIJO: si el panel creciera al apretar un botón, el teclado bajaría y el dedo quedaría fuera de la tecla (se soltaría sola). Se muestra la ficha de la última tecla apretada
  // (o la que se soltó) y, si hay más dedos, sus nombres al lado.
  const id = apretados.length ? apretados[apretados.length - 1] : ultimo, i = id ? info(id) : null, vivo = !!id && apretados.includes(id), c = i ? COLOR[i.sonido] || "#ff8a80" : "#9a9aa0";
  const otros = apretados.filter((x) => x !== id);
  return (
    <div data-probar-botones="" style={{ display: "grid", gap: 4, height: 122, boxSizing: "border-box", overflow: "hidden", padding: "8px 10px", margin: "0 0 6px", background: "#101013", border: "1px solid #2a2a2e", borderRadius: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ flex: 1, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9a9aa0" }}>🔍 Probar botones · fuelle {bellows === "abre" ? "ABRIENDO" : "CERRANDO"}</span>
        {otros.length > 0 && <span style={{ fontSize: 12, color: "#c9c9ce" }}>también: {otros.join(" · ")}</span>}
        <button data-probar-cerrar="" onClick={onCerrar} style={{ background: "transparent", color: "#c9c9ce", border: "1px solid #2a2a2e", borderRadius: 8, padding: "4px 10px", cursor: "pointer" }}>✕ Cerrar</button>
      </div>
      {!id && <p data-probar-vacio="" style={{ margin: 0, fontSize: 14, color: "#c9c9ce" }}>Tocá un botón del teclado: acá ves cuál es y cómo suena.</p>}
      {id && !i && <p style={{ margin: 0, color: "#ff8a80", fontSize: 13 }}>{id}: sin nota para este fuelle</p>}
      {i && (
        <div data-probar-boton={id} data-sonando={vivo ? "1" : "0"} style={{ display: "flex", alignItems: "center", gap: 12, opacity: vivo ? 1 : 0.6 }}>
          <span style={{ fontSize: 34, fontWeight: 900, color: "#fff", minWidth: 74, fontFamily: "ui-monospace,monospace" }}>{i.id}</span>
          <div style={{ display: "grid", gap: 2, minWidth: 0 }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: "#fff" }}>{i.escrita} <span style={{ fontSize: 12, fontWeight: 400, color: "#9a9aa0" }}>({i.mano} · {i.fuelle === "abre" ? "abriendo" : "cerrando"} · MIDI {i.midi})</span></span>
            <span style={{ fontSize: 12.5, color: "#c9c9ce" }}>Suena {i.real} · {i.hz} Hz · {i.fuelle === "abre" ? "cerrando" : "abriendo"} sería {i.otro.nota}</span>
            <span data-probar-sonido={i.sonido} style={{ fontSize: 12.5, color: c }}>● {i.texto}</span>
          </div>
          {vivo && <span style={{ marginLeft: "auto", fontSize: 11, color: "#3ddc84" }}>● apretado</span>}
        </div>)}
    </div>
  );
}
