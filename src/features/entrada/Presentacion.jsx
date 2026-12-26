// Presentacion-1 (26-dic-2026, Mauro: «esa página de presentación debería ser para quien encuentre y descarga o accede a la app sin tener un pedido de registro de alumno»): lo primero que
// ve quien llega por un link. Un botón para probar sin dar ningún dato, y cómo sigue. Quien ya entró alguna vez en este aparato no la ve: va directo a «Entrar» (Puerta.jsx).
import { UI_FONT, TONO } from "../../shared/ui/tema.js";
import { Idioma } from "../../shared/ui/Idioma.jsx";

const PASOS = [
  ["Probás", "Recorrés el sitio y tocás, sin cuenta y sin dar tu mail."],
  ["Pedís ser alumno", "Si te gusta, dejás tu mail y tu nivel."],
  ["Empezás con un profesor", "Hablamos con vos, te asignamos un profesor y te deja tus ejercicios."],
];
const boton = (lleno) => ({ fontFamily: UI_FONT, fontSize: 16.5, fontWeight: 700, minHeight: 52, padding: "0 26px", borderRadius: 14, cursor: "pointer", border: `1px solid ${lleno ? TONO.acento : TONO.linea}`, background: lleno ? TONO.acento : "transparent", color: lleno ? "#04211c" : TONO.texto });

export function Presentacion({ probar, entrar }) {
  return (
    <div data-presentacion style={{ minHeight: "100vh", background: TONO.fondo, color: TONO.texto, fontFamily: UI_FONT }}>
      <div style={{ maxWidth: 1040, margin: "0 auto", padding: "calc(14px + env(safe-area-inset-top,0px)) 20px 40px" }}>
        <header style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <img src="/fuelle-96.png" alt="" width="36" height="36" />
          <b style={{ fontSize: 16, letterSpacing: "0.16em", textTransform: "uppercase" }}>BandoMaps</b>
          <button type="button" data-ya-tengo onClick={entrar} style={{ ...boton(false), marginLeft: "auto", fontSize: 14, minHeight: 42, padding: "0 16px", borderRadius: 11 }}>Entrar</button>
        </header>

        <main style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,330px),1fr))", gap: "30px 44px", alignItems: "center", marginTop: "clamp(28px,7vh,72px)" }}>
          <div>
            <h1 style={{ fontSize: "clamp(33px,6vw,50px)", lineHeight: 1.08, letterSpacing: "-0.03em", fontWeight: 760, margin: 0, textWrap: "balance" }}>Aprendé bandoneón tocando</h1>
            <p style={{ fontSize: 17, lineHeight: 1.55, color: "#c6c6cc", margin: "16px 0 24px", maxWidth: 440 }}>Se ilumina el botón y lo tocás. Podés practicar en la pantalla o con tu bandoneón y el micrófono.</p>
            <button type="button" data-probar onClick={probar} style={boton(true)}>Probar ahora</button>
            <p style={{ fontSize: 13.5, color: TONO.suave, margin: "12px 0 0", lineHeight: 1.5 }}>Sin cuenta. El sitio está en etapa de prueba y no se cobra nada.</p>
          </div>
          <img src="/entrada/practica.jpg" alt="La Práctica guiada: el teclado del bandoneón con el botón que hay que tocar iluminado." width="1280" height="720" style={{ width: "100%", height: "auto", display: "block", borderRadius: 18, border: `1px solid ${TONO.linea}` }} />
        </main>

        <section aria-label="Cómo sigue" style={{ marginTop: "clamp(36px,8vh,72px)" }}>
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,230px),1fr))", gap: 24 }}>
            {PASOS.map(([t, d], i) => (
              <li key={t} style={{ borderTop: `2px solid ${i ? TONO.linea : TONO.acento}`, paddingTop: 13 }}>
                <b style={{ display: "block", fontSize: 16 }}>{t}</b>
                <span style={{ display: "block", fontSize: 14, lineHeight: 1.5, color: TONO.suave, marginTop: 4 }}>{d}</span>
              </li>
            ))}
          </ol>
        </section>

        <footer style={{ marginTop: 44, display: "flex", flexWrap: "wrap", gap: "14px 24px", alignItems: "center", fontSize: 13.5 }}>
          <span style={{ width: 200 }}><Idioma /></span>
          <a href="/privacidad.html" style={{ color: TONO.suave, padding: "10px 0" }}>Qué datos se guardan</a>
          <a href="/condiciones.html" style={{ color: TONO.suave, padding: "10px 0" }}>Condiciones de uso</a>
        </footer>
      </div>
    </div>
  );
}
