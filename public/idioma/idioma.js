// public/idioma/idioma.js — BandoMaps en inglés (idioma-1, 22-dic-2026, Mauro: «haz una traducción del sitio para inglés»).
//
// El código sigue escrito en castellano, y es la fuente. Si la persona eligió inglés, esta capa traduce LO QUE SE VE: cada texto que aparece en la pantalla se busca
// en el diccionario (en.js) y se cambia ahí mismo, sin tocar los nodos (por eso convive con React). Lo que no está en el diccionario queda en castellano: nunca rompe nada.
// Sirve igual para la app compilada, para las páginas de public/ y para las APK, que muestran este mismo sitio.
//   · Qué idioma: `?lang=en` en la dirección manda; si no, lo último que se eligió en el aparato. De entrada, castellano. No se adivina por el navegador.
//   · No se traduce lo que escribe la gente: nombres, mensajes, canciones (dentro de [data-nombre], [data-no-traducir] o translate="no", y los campos de texto).
//   · Las notas se dicen como se dicen en inglés: Do Re Mi → C D E.
// Las funciones de arriba son puras (banco pruebas/idioma.mjs); las de abajo tocan la página.
export const VERSION = "idioma-2";
export const CLAVE = "bandomaps_idioma";
export const IDIOMAS = [["es", "Español"], ["en", "English"]];

const NOTA = { Do: "C", Re: "D", Mi: "E", Fa: "F", Sol: "G", La: "A", Si: "B" };
const UNA = "(?:Do|Re|Mi|Fa|Sol|La|Si)(?:[♯♭#]|b(?![a-z]))?m?(?:\\+?△7|ø7|[°+]7?|\\d)?(?![a-záéíóúñ])";
const SEPARA = "[\\s,·–—\\-/+→()|]+", SOLO_NOTAS = new RegExp(`^${UNA}(?:${SEPARA}${UNA})*$`);
const GRANDE = "(?:DO|RE|MI|FA|SOL|LA|SI)[♯♭#]?\\d?", SOLO_GRANDES = new RegExp(`^${GRANDE}(?:${SEPARA}${GRANDE})*$`);
/** «Do♯4», «Sol», «Re – Fa# – La» → en letras. null si no son sólo notas. */
export function notas(t) {
  if (SOLO_GRANDES.test(t)) return t.replace(/DO|RE|MI|FA|SOL|LA|SI/g, (n) => NOTA[n[0] + n.slice(1).toLowerCase()]);
  if (!SOLO_NOTAS.test(t)) return null;
  return t.replace(/(Do|Re|Mi|Fa|Sol|La|Si)/g, (n) => NOTA[n]);
}

/** Arma el traductor de un diccionario { "texto": "text", "Quedan {} notas": "{} notes left" }. En una entrada con huecos, {} traduce lo que haya en el hueco y {=} lo deja
 *  como está (un nombre); en la traducción, {1} {2}… cambian el orden. */
export function traductor(dic, estricto = false) {   // estricto: de a pedazos, sólo si se saben todos (el banco, para no dar por hecho lo que está a medias)
  const exactas = new Map(), formas = [];
  for (const [es, en] of Object.entries(dic)) {
    if (!/\{=?\}/.test(es)) { exactas.set(es, en); continue; }
    const deja = [], partes = es.split(/(\{=?\})/).map((p) => (p === "{}" || p === "{=}" ? (deja.push(p === "{=}"), "([\\s\\S]*?)") : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    formas.push({ re: new RegExp("^" + partes.join("") + "$"), en, deja, peso: es.replace(/\{=?\}|[^a-záéíóúñ]/gi, "").length });
  }
  formas.sort((a, b) => b.peso - a.peso);   // la más precisa primero
  const memo = new Map();
  const sabido = (x) => !/[a-záéíóúñ]/i.test(x) || /^[A-G][#b♯♭]?m?\d?$/.test(x) || uno(x, 9) !== null || (/, /.test(x) && x.split(", ").every((y) => uno(y, 9) !== null));
  const uno = (t, hondo) => {
    if (exactas.has(t)) return exactas.get(t);
    const n = notas(t); if (n !== null) return n;
    if (hondo < 4) for (const f of formas) {
      const m = f.re.exec(t); if (!m) continue;
      if (f.peso < 7 && !m.slice(1).every((x, i) => (f.deja[i] && f.peso > 3) || sabido(x.trim()))) continue;   // «{} de {}» encaja con cualquier frase: sólo si se sabe todo
      const v = m.slice(1).map((x, i) => (f.deja[i] ? x : conBordes(x, hondo + 1)));
      let k = 0;
      return f.en.replace(/\{(\d*)\}/g, (_, d) => v[d ? d - 1 : k++] ?? "");
    }
    return hondo < 4 ? partido(t, hondo) : null;
  };
  // Lo que no está entero: sin el ícono o el punto de los costados («♩ Teoría»), en MAYÚSCULAS, o de a pedazos («Entrenador · Escalas», «Con más errores: arpegios»).
  const partido = (t, hondo) => {
    const m = /^([^a-záéíóúñ¿¡0-9«“(]*)([\s\S]*?)([^a-záéíóúñ0-9?!»”)°]*)$/i.exec(t);
    if (m && m[2] && m[2] !== t) { const r = uno(m[2], hondo + 1); if (r !== null) return m[1] + r + m[3]; }
    const g = /^(.*\S) ([\d.,%°+-]+)$/.exec(t); if (g) { const r = uno(g[1], hondo + 1); if (r !== null) return r + " " + g[2]; }
    if (/[A-ZÁÉÍÓÚÑ]{2}/.test(t) && t === t.toUpperCase()) { const b = t.toLowerCase(), r = exactas.get(b) ?? exactas.get(b[0].toUpperCase() + b.slice(1)); if (r) return r.toUpperCase(); }
    for (const sep of [" · ", ": ", ", "]) if (t.includes(sep)) {
      const ps = t.split(sep), rs = ps.map((x) => uno(x, sep === ", " ? 9 : hondo + 1));
      if (sep === ", " || estricto ? rs.every((x, i) => x !== null || !/[a-záéíóúñ]/i.test(ps[i])) : rs.some((x) => x !== null)) return rs.map((x, i) => x ?? ps[i]).join(sep);
    }
    return null;
  };
  const conBordes = (s, hondo) => {
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), t = m[2].replace(/\s+/g, " ");
    if (!/[a-záéíóúñ]/i.test(t)) return s;
    const r = uno(t, hondo);
    return r === null ? s : m[1] + r + m[3];
  };
  return (s) => {
    const k = String(s); if (memo.has(k)) return memo.get(k);
    const r = conBordes(k, 0);
    if (memo.size > 4000) memo.clear();
    memo.set(k, r); return r;
  };
}

/** El idioma elegido: el de la dirección (?lang=en) o el último guardado; si no, castellano. */
export function idiomaDe(busqueda, guardado) {
  const l = new URLSearchParams(busqueda || "").get("lang") || guardado;
  return IDIOMAS.some(([id]) => id === l) ? l : "es";
}

// ─── De acá para abajo, la página ───
const guardado = () => { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } };
export const idioma = () => idiomaDe(location.search, guardado());
export function elegir(l) {
  try { localStorage.setItem(CLAVE, l); } catch (e) {}
  const u = new URL(location.href); u.searchParams.set("lang", l); location.assign(u);
}

const ATRIBUTOS = ["placeholder", "title", "aria-label", "alt"];
const DE_GENTE = "[data-no-traducir],[data-nombre],[translate=no]", AJENO = DE_GENTE + ",textarea,script,style,code";
/** Traduce lo que hay y lo que vaya apareciendo dentro de `raiz`. */
export function vigilar(raiz, t) {
  const ajeno = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; return !e || !!e.closest(AJENO); };
  const texto = (n) => { const v = n.nodeValue; if (!v || !/[a-záéíóúñ]/i.test(v) || ajeno(n)) return; const r = t(v); if (r !== v) n.nodeValue = r; };
  const atributos = (e) => { for (const a of ATRIBUTOS) { const v = e.getAttribute(a); if (v && !e.closest(DE_GENTE)) { const r = t(v); if (r !== v) e.setAttribute(a, r); } } };
  const todo = (n) => {
    if (n.nodeType === 3) return texto(n);
    if (n.nodeType !== 1) return;
    atributos(n);
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (w.nextNode()) { if (w.currentNode.nodeType === 3) texto(w.currentNode); else atributos(w.currentNode); }
  };
  todo(raiz);
  const ob = new MutationObserver((ms) => { for (const m of ms) { if (m.type === "childList") m.addedNodes.forEach(todo); else if (m.type === "characterData") texto(m.target); else atributos(m.target); } });
  ob.observe(raiz, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  return () => ob.disconnect();
}

/** Prende el inglés si es lo elegido. Deja guardado lo que diga la dirección, para la próxima vez. */
export async function iniciar() {
  const l = idioma();
  if (l !== guardado() && new URLSearchParams(location.search).has("lang")) { try { localStorage.setItem(CLAVE, l); } catch (e) {} }
  try { window.BandoNativa.idioma(l); } catch (e) {}   // dentro de la APK: sus avisos propios (versión nueva, sin conexión) van en el mismo idioma
  if (l !== "en") return l;
  const t = traductor((await import("./en.js")).EN);
  document.documentElement.lang = "en";
  vigilar(document.documentElement, t);
  for (const f of ["alert", "confirm", "prompt"]) { const de = window[f]; if (de) window[f] = (m, ...x) => de.call(window, t(m), ...x); }
  const C = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;   // las notas escritas adentro de un dibujo
  if (C) for (const f of ["fillText", "strokeText"]) { const de = C[f]; C[f] = function (s, ...x) { return de.call(this, t(s), ...x); }; }
  return l;
}

/** El selector ES | EN para las páginas de public/ (la app compilada tiene el suyo: shared/ui/Idioma.jsx). */
export function ponerSelector(donde) {
  if (!donde) return;
  donde.setAttribute("data-idioma", ""); donde.setAttribute("data-no-traducir", ""); donde.setAttribute("role", "group"); donde.setAttribute("aria-label", "Idioma / Language");
  for (const [id, rot] of IDIOMAS) {
    const b = document.createElement("button"), on = idioma() === id;
    b.type = "button"; b.lang = id; b.textContent = rot; b.setAttribute("aria-pressed", on);
    b.style.cssText = `font:600 13px Inter,system-ui,sans-serif;padding:8px 12px;margin:0;width:auto;border:0;border-radius:8px;cursor:pointer;background:${on ? "#26262a" : "transparent"};color:${on ? "#f0f0f2" : "#9c9ca3"}`;
    b.onclick = () => { if (!on) elegir(id); };
    donde.append(b);
  }
}
