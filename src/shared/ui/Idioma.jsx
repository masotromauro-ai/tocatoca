// Idioma-1 (22-dic-2026): Español | English. Elegirlo recarga la página: la traducción la hace public/idioma/idioma.js (main.jsx la prende antes de dibujar).
// Va en la entrada y en el menú de la cuenta. Cada idioma se escribe en su idioma, así lo encuentra quien no lee el otro.
import { CLAVES } from "../claves.js";
import { UI_FONT } from "./tema.js";

const actual = () => (document.documentElement.lang === "en" ? "en" : "es");
function elegir(l) {
  try { localStorage.setItem(CLAVES.idioma, l); } catch (e) {}
  const u = new URL(location.href); u.searchParams.set("lang", l); location.assign(u);
}
export function Idioma() {
  const l = actual();
  return (
    <div data-idioma data-no-traducir role="group" aria-label="Idioma / Language" style={{ display: "flex", gap: 2, padding: 3, borderRadius: 11, background: "#0b0b0c", border: "1px solid #26262a" }}>
      {[["es", "Español"], ["en", "English"]].map(([id, rot]) => (
        <button key={id} type="button" lang={id} aria-pressed={l === id} onClick={() => l !== id && elegir(id)}
          style={{ flex: 1, fontFamily: UI_FONT, fontSize: 13, fontWeight: 600, padding: "8px 10px", border: 0, borderRadius: 8, cursor: "pointer", background: l === id ? "#26262a" : "transparent", color: l === id ? "#f0f0f2" : "#9c9ca3" }}>{rot}</button>
      ))}
    </div>
  );
}
