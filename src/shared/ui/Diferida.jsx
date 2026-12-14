// Diferida-1 (11-dic-2026, pestanas-1): la envoltura de las pestañas que se bajan a pedido (src/pestanas.js).
// Mientras llega dice «Cargando…»; si no llega (sin señal y nunca abierta en este aparato) lo dice y ofrece reintentar, en vez de dejar la pantalla en blanco.
import { Component, Suspense } from "react";
import { UI_FONT } from "./tema.js";

const caja = { fontFamily: UI_FONT, color: "#8a8a90", fontSize: 14, padding: "48px 16px", textAlign: "center" };

class Atajo extends Component {
  constructor(p) { super(p); this.state = { mal: false }; }
  static getDerivedStateFromError() { return { mal: true }; }
  render() {
    if (!this.state.mal) return this.props.children;
    return (
      <div role="alert" data-diferida-fallo style={caja}>
        <p style={{ margin: "0 0 12px" }}>No se pudo cargar esta parte. Puede ser la conexión.</p>
        <button onClick={() => location.reload()} style={{ fontFamily: UI_FONT, fontSize: 14, fontWeight: 700, padding: "10px 18px", borderRadius: 999, border: "1px solid #3a3a40", background: "transparent", color: "#ececec", cursor: "pointer" }}>Reintentar</button>
      </div>
    );
  }
}

export function Diferida({ children }) {
  return (
    <Atajo>
      <Suspense fallback={<div data-diferida-cargando aria-busy="true" style={caja}>Cargando…</div>}>{children}</Suspense>
    </Atajo>
  );
}
