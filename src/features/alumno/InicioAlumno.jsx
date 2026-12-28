// InicioAlumno-6 (26-dic-2026: `pie`, la invitación a quien está probando) · InicioAlumno-5 (26-dic-2026: la «i» que explica cada botón, shared/ui/Explica.jsx) · InicioAlumno-4 (22-dic-2026, interfaz-1, Mauro: «más agradable, intuitiva y minimalista… un alumno que pueda, tocando pocos botones, comenzar a practicar directamente,
// y si quiere extenderse a la comprensión de los fundamentos… que sea a partir de un botón»): UN botón grande que ya arranca el ejercicio donde se había dejado, Canciones,
// y «Explorar» para todo lo demás. Los accesos chicos (mensajes, tareas, calibrar) van en una línea. Es el mismo inicio para las tres vistas.
// No decide nada: recibe `irA` y `practicar` de App.jsx; qué pestañas hay lo dice shared/roles.js.
import { sufijo } from "../../shared/integrante.js";
import { UI_FONT, TONO } from "../../shared/ui/tema.js";
import { CLAVES } from "../../shared/claves.js";
import { PESTANAS } from "../../shared/catalogo.js";
import { Explica } from "../../shared/ui/Explica.jsx";

/** Con qué ejercicio seguiría (lo último que se abrió en este aparato), o "" la primera vez. */
function ultimoEjercicio() {
  try { return String((JSON.parse(localStorage.getItem(CLAVES.guiada + sufijo()) || "{}")).ultimoTitulo || ""); } catch (e) { return ""; }
}

export function InicioAlumno({ irA, practicar, accesos, nombre = "", nivel = "", sinLeer = false, pie = null, canciones = true }) {
  const ultimo = ultimoEjercicio();
  return (
    <div data-inicio className="stagger" style={{ fontFamily: UI_FONT, maxWidth: 520, margin: "0 auto", paddingTop: "min(5vh,40px)" }}>
      <p data-saludo style={{ margin: "0 0 20px", fontSize: 15, color: TONO.suave }}>
        <span>{nombre ? "Hola, " + nombre : "Hola"}</span>{nivel && <span data-nivel-inicio style={{ marginLeft: 8, fontSize: 12, color: TONO.tenue }}>{nivel}</span>}
      </p>
      <div style={{ position: "relative" }}>
      <button className="inicio-tarjeta" data-practicar onClick={practicar}
        style={{ display: "flex", alignItems: "center", gap: 18, width: "100%", textAlign: "left", background: TONO.acento, border: 0, borderRadius: 24, padding: "30px 24px", color: "#04211c", cursor: "pointer", fontFamily: UI_FONT }}>
        <span aria-hidden style={{ width: 58, height: 58, borderRadius: "50%", background: "#04211c", color: TONO.acento, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, paddingLeft: 4, flexShrink: 0 }}>▶</span>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em" }}>Practicar</span>
          <span data-seguis style={{ display: "block", fontSize: 14, lineHeight: 1.4, marginTop: 3, opacity: .82 }}>{ultimo ? <><span>Seguís con</span> <span>{ultimo}</span></> : "Tocá el botón que se ilumina."}</span>
        </span>
      </button>
      <Explica id="guiada" titulo="Practicar" abrir={practicar} color="#04211c" style={{ position: "absolute", top: 6, right: 6 }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: canciones ? "1fr 1fr" : "1fr", gap: 12, marginTop: 12 }}>
        {[["cancion", "Las notas caen sobre el teclado."], ["explorar", "Entender la música, a tu ritmo."]].filter(([id]) => canciones || id !== "cancion").map(([id, texto]) => (
          <div key={id} style={{ position: "relative", display: "flex" }}>
          <button className={id === "explorar" ? "inicio-explorar" : "inicio-tarjeta"} data-ir={id} onClick={() => irA(id)}
            style={{ flex: 1, textAlign: "left", background: TONO.carta, border: `1px solid ${TONO.linea}`, borderRadius: 20, padding: "20px 18px", color: TONO.texto, cursor: "pointer", fontFamily: UI_FONT, minHeight: 128, display: "flex", flexDirection: "column" }}>
            <span aria-hidden style={{ fontSize: 22, color: id === "explorar" ? "#a78bfa" : TONO.acento }}>{PESTANAS[id].icon}</span>
            <span style={{ fontSize: 17, fontWeight: 700, marginTop: "auto" }}>{PESTANAS[id].label}</span>
            <span style={{ fontSize: 13, color: TONO.suave, lineHeight: 1.4, marginTop: 3 }}>{texto}</span>
          </button>
          <Explica id={id} abrir={() => irA(id)} style={{ position: "absolute", top: 4, right: 4 }} />
          </div>
        ))}
      </div>
      {accesos.length > 0 && (
        <div data-accesos style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", marginTop: 26 }}>
          {accesos.map((id) => (
            <span key={id} style={{ display: "inline-flex", alignItems: "center", border: `1px solid ${TONO.linea}`, borderRadius: 12 }}>
            <button data-ir={id} onClick={() => irA(id)}
              style={{ fontFamily: UI_FONT, fontSize: 13.5, fontWeight: 550, padding: "10px 0 10px 12px", minHeight: 42, background: "transparent", border: 0, color: "#d0d0d6", cursor: "pointer" }}>
              {PESTANAS[id].label}{id === "mensajes" && sinLeer && <span data-mensajes-sin-leer role="img" aria-label="mensajes sin leer" style={{ marginLeft: 6, color: TONO.acento }}>●</span>}
            </button>
            <Explica id={id} abrir={() => irA(id)} style={{ width: 36 }} />
            </span>
          ))}
        </div>
      )}
      {pie}
    </div>
  );
}
