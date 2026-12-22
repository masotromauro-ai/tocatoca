// pruebas/idioma.mjs (idioma-1, 22-dic-2026): la capa que pone la app en inglés. Sin navegador: `node pruebas/idioma.mjs`.
// Lo principal: que no quede un texto sin su inglés. Si se escribe uno nuevo en castellano y no se agrega a public/idioma/en.js, este banco falla y dice cuál.
import fs from "node:fs";
import { traductor, notas, idiomaDe } from "../public/idioma/idioma.js";
import { EN } from "../public/idioma/en.js";
import { textos } from "../herramientas/textos.mjs";

let ok = 0, mal = 0;
const caso = (n, f) => { try { const r = f(); if (r === false) throw new Error("no se cumple"); ok++; } catch (e) { mal++; console.log("✖ " + n + ": " + e.message); } };
const igual = (a, b) => { if (a !== b) throw new Error(`«${a}» ≠ «${b}»`); };

caso("las notas se dicen en inglés", () => { igual(notas("Do♯4"), "C♯4"); igual(notas("Re – Fa# – La"), "D – F# – A"); igual(notas("Sib"), "Bb"); });
caso("lo que no es sólo notas no se toca", () => { igual(notas("La casa"), null); igual(notas("Sin nivel"), null); igual(notas("Mirá"), null); });
const t = traductor({ "Hola": "Hello", "Hola, {=}": "Hello, {}", "Mano {}": "{} hand", "derecha": "right", "Escala {} de {}": "{2} {1} scale", "mayor": "major", "Quedan {}": "{} left" });
caso("texto exacto, con sus espacios", () => igual(t("  Hola "), "  Hello "));
caso("un hueco se traduce y cambia de lugar", () => { igual(t("Mano derecha"), "right hand"); igual(t("Escala mayor de Fa#"), "F# major scale"); });
caso("un nombre no se traduce", () => igual(t("Hola, Sol"), "Hello, Sol"));
caso("lo que no está queda en castellano", () => igual(t("Otra cosa"), "Otra cosa"));
caso("traducir dos veces da lo mismo", () => igual(t(t("Mano derecha")), "right hand"));
caso("qué idioma", () => { igual(idiomaDe("?lang=en", null), "en"); igual(idiomaDe("?lang=es", "en"), "es"); igual(idiomaDe("", "en"), "en"); igual(idiomaDe("?lang=xx", null), "es"); igual(idiomaDe("", null), "es"); });

const cuenta = (s) => (s.match(/\{=?\d*\}/g) || []).length;
caso("cada traducción usa los mismos huecos que su original", () => { const m = Object.entries(EN).filter(([a, b]) => cuenta(a) !== cuenta(b)); if (m.length) throw new Error(m.map(([a]) => a).slice(0, 5).join(" | ")); });
caso("ninguna traducción vacía", () => { const m = Object.entries(EN).filter(([, b]) => !b.trim()); if (m.length) throw new Error(m.map(([a]) => a).join(" | ")); });
const real = traductor(EN, true);
caso("no queda un solo texto del código sin su inglés", () => {
  const falta = [];
  for (const [f, l] of Object.entries(textos())) for (const s of l) if (!(s in EN) && real(s) === s) falta.push(f + ": " + s);
  if (falta.length) throw new Error(falta.length + " sin traducir (van en public/idioma/en.js)\n   " + falta.slice(0, 25).join("\n   "));
});
caso("las páginas sueltas cargan el idioma", () => { for (const p of ["registro", "usuarios", "practica", "gestos", "codigo"]) if (!fs.readFileSync(new URL(`../public/${p}.html`, import.meta.url), "utf8").includes('src="./idioma/pagina.js"')) throw new Error(p); });

console.log(`\nidioma: ${ok} bien, ${mal} mal · ${Object.keys(EN).length} textos en el diccionario`);
process.exit(mal ? 1 : 0);
