// herramientas/textos.mjs (idioma-1, 22-dic-2026): los textos en castellano que la app puede mostrar, sacados del código con su árbol de sintaxis. Lo usa el banco pruebas/idioma.mjs
// para saber qué falta en public/idioma/en.js. `node herramientas/textos.mjs [--faltan]` los lista. Un hueco ({nombre}, {n}) sale como {}.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const RAIZ = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const anda = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? anda(d + "/" + e.name) : /\.(jsx?|html)$/.test(e.name) ? [d + "/" + e.name] : []));
const VISIBLES = /^(placeholder|title|aria-label|alt)$/, NUNCA = /^(style|className|class|id|key|d|viewBox|type|href|src|rel|role|htmlFor|lang|name|fill|stroke|transform|points|autoComplete|inputMode|data-.*|aria-(?!label).*)$/;
// Lo mismo en los dos idiomas (nombres propios, títulos, cifrados con palabras): no hace falta traducirlo.
const IGUALES = new Set(["BandoMaps", "La Cumparsita", "Autumn Leaves", "All The Things You Are", "Giant Steps (Coltrane)", "So What (modal)", "Solar (Miles Davis)", "Wave (Tom Jobim)", "Choro / MPB", "Son montuno (Cuba)", "Salsa / Mambo", "Candombe (Uruguay)", "Turnaround I–VI–II–V", "Jazz", "Android", "App.jsx", "↑ CSV", "{} CSS", "⊞ Grid", "⊞ Grid ON", "Isaac Newton (1704).", "Alexander Scriabin (1910).", "clavier à lumières", "Opticks", "Chakra", "MediaPipe", "Gerardo Matos Rodríguez (1897–1948)", "Idioma / Language", "Español", "English", "Oct.", "Har", "· base", "V sus4 → V7", "I7#9 — Blues", "V7alt → I", "V7sus4 → V7", "maj7 · m7 · m7♭5 · dim7", "Alt.", "° dim", "Hz)", "Hz ·", "· MIDI", "{} ms", "({} ms)", "{} nm", "{}{} cents", "Right", "maria@gmail.com, maria&#10;juan@hotmail.com"]);
const ACORDES = /^([A-G][#b♯♭]?(m|maj|dim|alt|sus|b|#|♯|♭|\d|°|ø)*|[IV]+ ?(m|maj)?\d*|Do|Re|Mi|Fa|Sol|La|Si|Dom\.|Sus\d|sus\d|[♯♭b#]\d+|\d♭ \([\w,]+\)|–|·)( |$)/;
const soloAcordes = (t) => { let r = t; while (r) { const m = ACORDES.exec(r); if (!m) return false; r = r.slice(m[0].length); } return true; };
const NO = [/^\/[*/]/, /^@keyframes/, /^class Pcm/, /^(top|bottom) (left|right)$/, /^\d* ?(\d+(px)? )+(\d+px|\{\}px)/, /^(\d+(px)? )+\d+(px)?$/, /^\{\}px \{\}px$/, /^(transform|background) \.\d+s/, /^(ajuste|interruptor)[- ]/, /^(input|button), /, /^\{ id:|^const \{\}/, /^(codigo|gestos)-\w+ \d/, /^\w+Error$/, /^(msg|veredicto) \{\}$/, /^([✕\d] )?(Do|Re|Mi|Fa|Sol|La|Si)[#b♯♭]?\d?(:[\d.]+(@\d)?)?( \w+#?\d?:\S+)*$/, /^[#.\[][\w=-]/, /^(rgba?|hsla?|var|calc|url|linear-gradient|radial-gradient|translate|scale|rotate|inset|repeat|minmax|min|max|drop-shadow|blur|clamp)\(/, /(\d(px|vh|vw|dvh|em|fr|ms|s)\b.*(solid|dashed|ease|rgba|#|\bauto\b|px|em\b))/, /(sans-serif|bandomaps_|https?:|border-box|@import|;base64|nowrap|ease-out)/, /^[a-z]+[A-Z]\w*$/, /^[\w-]+\/[\w./-]+$/, /^[MmLlZzCcAaHhVv0-9 .,{}-]+$/, /^(w|h|p|m|px|py|text|flex|grid|bg|font|mb|mt|ml|mr|rounded|border|gap|space|max-w|items|block|inline|hidden|absolute|relative)-[\w[\]./:-]+( |$)/, /^(flex|grid|block|hidden|absolute|relative|inline-block|w-full)( [\w:[\]./-]+)+$/];
export const visible = (t) => /[a-záéíóúñ]{2,}/i.test(t.replace(/\{\}/g, "")) && !IGUALES.has(t) && !soloAcordes(t) && !NO.some((r) => r.test(t)) && (/ /.test(t) ? true : /^[«¿¡(]?[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(t) || /[áéíóúñ]/.test(t));

export function textosDeJs(src, r) {
  const { parse } = r("@babel/parser"), tr = r("@babel/traverse").default, s = new Set();
  const pon = (t) => { const x = t.replace(/\s+/g, " ").trim(); if (visible(x)) s.add(x); };
  const fuera = (p) => { for (let q = p; q; q = q.parentPath) if (q.isJSXAttribute()) { const n = String(q.node.name.name); return !VISIBLES.test(n) && NUNCA.test(n); } return false; };
  const saltea = (p) => { const u = p.parent, t = u.type; return t === "ImportDeclaration" || t.startsWith("Export") || t === "Directive" || (t === "ObjectProperty" && u.key === p.node && !u.computed) || (t === "BinaryExpression" && /==/.test(u.operator)) || (t === "SwitchCase") || (t === "MemberExpression")
    || (t === "CallExpression" && /^(getItem|setItem|removeItem|querySelector|querySelectorAll|closest|addEventListener|removeEventListener|matches|require|includes|startsWith|endsWith|split|collection|doc|getContext|matchMedia|createElement|getAttribute|indexOf|test)$/.test((u.callee.property || u.callee).name || "")) || fuera(p); };
  // "a " + n + " b" es UN texto en la pantalla: se junta, con {} en lo que se calcula
  const suma = (n) => (n.type === "BinaryExpression" && n.operator === "+" ? suma(n.left) + suma(n.right) : n.type === "StringLiteral" ? n.value : n.type === "TemplateLiteral" ? n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? "{}" : "")).join("") : "{}");
  const enSuma = (p) => p.parent.type === "BinaryExpression" && p.parent.operator === "+";
  const uno = (t) => (/<\/?\w/.test(t) ? textosDeHtml(t).forEach(pon) : pon(t));
  tr(parse(src, { sourceType: "module", plugins: ["jsx"] }), {
    BinaryExpression(p) { if (p.node.operator === "+" && !enSuma(p) && !saltea(p) && /StringLiteral|TemplateLiteral/.test(JSON.stringify([p.node.left.type, p.node.right.type]) + JSON.stringify(p.node))) uno(suma(p.node)); },
    JSXText(p) { pon(p.node.value); },
    StringLiteral(p) { if (!saltea(p) && !enSuma(p)) uno(p.node.value); },
    TemplateLiteral(p) { if (!saltea(p) && !enSuma(p) && p.parent.type !== "TaggedTemplateExpression") uno(suma(p.node)); },
  });
  return s;
}
export function textosDeHtml(h) {
  const s = new Set(), x = h.replace(/<!--[\s\S]*?-->/g, "").replace(/<(style|script)[\s\S]*?<\/\1>/g, "");
  for (const m of x.matchAll(/\b(?:placeholder|title|aria-label|alt)="([^"]+)"/g)) s.add(m[1]);
  x.replace(/<[^>]*>/g, "\u0001").split("\u0001").forEach((t) => s.add(t));
  const ent = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&nbsp;": " ", "&quot;": '"', "&laquo;": "«", "&raquo;": "»" };
  return [...s].map((t) => t.replace(/&\w+;/g, (e) => ent[e] || e).replace(/\s+/g, " ").trim()).filter(visible);
}
/** { archivo: [textos] } de src/ y de lo que public/ sirve a la gente. */
export function textos(raiz = RAIZ) {
  const r = createRequire(path.join(raiz, "package.json")), out = {};
  const fs_ = [...anda(raiz + "/src"), ...["cuenta", "codigo", "gestos"].flatMap((d) => anda(raiz + "/public/" + d)), ...["registro", "usuarios", "practica", "gestos", "codigo", "privacidad", "alumno", "administrador", "condiciones"].map((f) => raiz + "/public/" + f + ".html")];
  for (const f of fs_) {
    const t = fs.readFileSync(f, "utf8"), s = new Set();
    if (/pestanas\.js$/.test(f)) continue;   // nombres de componentes, no textos
    if (f.endsWith(".html")) { textosDeHtml(t).forEach((x) => s.add(x)); for (const m of t.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) textosDeJs(m[1], r).forEach((x) => s.add(x)); }
    else textosDeJs(t, r).forEach((x) => s.add(x));
    if (s.size) out[path.relative(raiz, f)] = [...s];
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const { traductor } = await import("../public/idioma/idioma.js"), faltan = process.argv.includes("--faltan");
  const { EN } = await import("../public/idioma/en.js"), t = faltan && traductor(EN, true);
  const vistos = new Set(); let n = 0;
  for (const [f, l] of Object.entries(textos())) { const x = l.filter((s) => !vistos.has(s) && (!t || (t(s) === s && !(s in EN)))); x.forEach((s) => vistos.add(s)); if (x.length) { console.log("== " + f); x.forEach((s) => { n++; console.log(s); }); } }
  console.error(n + (faltan ? " sin traducir" : " textos"));
}
